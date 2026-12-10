package com.stockwise.service;

import com.stockwise.dto.LotConsumptionStepDto;
import com.stockwise.dto.ValuationComparisonDto;
import com.stockwise.dto.ValuationResultDto;
import com.stockwise.model.Item;
import com.stockwise.model.PurchaseLot;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedList;
import java.util.List;
import java.util.Queue;
import java.util.Stack;

@Service
public class ValuationEngineService {

    public record AllocatedLot(
            Long lotId,
            int issuedQuantity,
            int newRemainingQuantity,
            BigDecimal unitPrice,
            BigDecimal subtotalCost
    ) {}

    public record AllocationPlan(
            BigDecimal totalCost,
            List<AllocatedLot> allocations
    ) {}

    /**
     * Live Stock Issue Allocation using Java Queue (FIFO: First-In, First-Out).
     * Polls oldest available purchase lots from the head of the Queue.
     */
    public AllocationPlan allocateLiveWithQueue(List<PurchaseLot> availableLots, int requestedQuantity) {
        List<PurchaseLot> chronological = new ArrayList<>(availableLots);
        chronological.sort(Comparator.comparing(PurchaseLot::getPurchaseDate).thenComparing(PurchaseLot::getLotId));

        Queue<PurchaseLot> fifoQueue = new LinkedList<>();
        for (PurchaseLot lot : chronological) {
            if (lot.getRemainingQuantity() > 0) {
                fifoQueue.offer(lot);
            }
        }

        int remainingToIssue = requestedQuantity;
        BigDecimal totalCost = BigDecimal.ZERO;
        List<AllocatedLot> allocations = new ArrayList<>();

        while (remainingToIssue > 0 && !fifoQueue.isEmpty()) {
            PurchaseLot frontLot = fifoQueue.poll();
            int availableInLot = frontLot.getRemainingQuantity();
            int take = Math.min(availableInLot, remainingToIssue);
            int newRemaining = availableInLot - take;
            BigDecimal subtotal = frontLot.getUnitPurchasePrice().multiply(BigDecimal.valueOf(take));

            totalCost = totalCost.add(subtotal);
            remainingToIssue -= take;
            allocations.add(new AllocatedLot(
                    frontLot.getLotId(),
                    take,
                    newRemaining,
                    frontLot.getUnitPurchasePrice(),
                    subtotal
            ));
        }

        if (remainingToIssue > 0) {
            throw new IllegalStateException("Insufficient stock in FIFO Queue to satisfy request.");
        }
        return new AllocationPlan(totalCost, allocations);
    }

    /**
     * Live Stock Issue Allocation using Java Stack (LIFO: Last-In, First-Out).
     * Pushes lots chronologically so the newest lot sits at the top of the Stack, then pops from top.
     */
    public AllocationPlan allocateLiveWithStack(List<PurchaseLot> availableLots, int requestedQuantity) {
        List<PurchaseLot> chronological = new ArrayList<>(availableLots);
        chronological.sort(Comparator.comparing(PurchaseLot::getPurchaseDate).thenComparing(PurchaseLot::getLotId));

        Stack<PurchaseLot> lifoStack = new Stack<>();
        for (PurchaseLot lot : chronological) {
            if (lot.getRemainingQuantity() > 0) {
                lifoStack.push(lot);
            }
        }

        int remainingToIssue = requestedQuantity;
        BigDecimal totalCost = BigDecimal.ZERO;
        List<AllocatedLot> allocations = new ArrayList<>();

        while (remainingToIssue > 0 && !lifoStack.isEmpty()) {
            PurchaseLot topLot = lifoStack.pop();
            int availableInLot = topLot.getRemainingQuantity();
            int take = Math.min(availableInLot, remainingToIssue);
            int newRemaining = availableInLot - take;
            BigDecimal subtotal = topLot.getUnitPurchasePrice().multiply(BigDecimal.valueOf(take));

            totalCost = totalCost.add(subtotal);
            remainingToIssue -= take;
            allocations.add(new AllocatedLot(
                    topLot.getLotId(),
                    take,
                    newRemaining,
                    topLot.getUnitPurchasePrice(),
                    subtotal
            ));
        }

        if (remainingToIssue > 0) {
            throw new IllegalStateException("Insufficient stock in LIFO Stack to satisfy request.");
        }
        return new AllocationPlan(totalCost, allocations);
    }

    /**
     * Independent FIFO Valuation on an item's original purchase lot snapshot using java.util.Queue.
     * Does not mutate database inventory.
     */
    public ValuationResultDto simulateFifoWithQueue(
            Item item,
            List<PurchaseLot> chronologicalLots,
            int requestedIssueQty,
            boolean useRemainingSnapshot
    ) {
        if (requestedIssueQty < 0) {
            throw new IllegalArgumentException("Requested issue quantity cannot be negative.");
        }

        Queue<PurchaseLot> queue = new LinkedList<>();
        List<String> trace = new ArrayList<>();

        int totalOriginalQty = 0;
        BigDecimal totalOriginalCost = BigDecimal.ZERO;

        for (PurchaseLot lot : chronologicalLots) {
            int qty = useRemainingSnapshot ? lot.getRemainingQuantity() : lot.getPurchasedQuantity();
            if (qty <= 0 && useRemainingSnapshot) {
                continue;
            }
            PurchaseLot copy = cloneLotWithQty(lot, qty);
            queue.offer(copy);
            totalOriginalQty += qty;
            totalOriginalCost = totalOriginalCost.add(copy.getUnitPurchasePrice().multiply(BigDecimal.valueOf(qty)));
            trace.add("ENQUEUE Lot #" + copy.getLotId() + " (" + copy.getPurchaseDate() + "): "
                    + qty + " units @ " + copy.getUnitPurchasePrice());
        }

        if (requestedIssueQty > totalOriginalQty) {
            throw new IllegalArgumentException(
                    "Requested issue quantity (" + requestedIssueQty + ") exceeds total available units (" + totalOriginalQty + ")."
            );
        }

        int remainingToIssue = requestedIssueQty;
        BigDecimal totalIssueCost = BigDecimal.ZERO;
        BigDecimal totalClosingValue = BigDecimal.ZERO;
        int closingQty = 0;
        List<LotConsumptionStepDto> steps = new ArrayList<>();
        int stepIndex = 1;

        while (!queue.isEmpty()) {
            PurchaseLot lot = queue.poll();
            int avail = lot.getRemainingQuantity();
            int issued = Math.min(avail, remainingToIssue);
            int remaining = avail - issued;
            remainingToIssue -= issued;

            BigDecimal stepCost = lot.getUnitPurchasePrice().multiply(BigDecimal.valueOf(issued));
            BigDecimal closingVal = lot.getUnitPurchasePrice().multiply(BigDecimal.valueOf(remaining));

            totalIssueCost = totalIssueCost.add(stepCost);
            totalClosingValue = totalClosingValue.add(closingVal);
            closingQty += remaining;

            String note = issued > 0
                    ? "DEQUEUE Lot #" + lot.getLotId() + ": issued " + issued + " units, " + remaining + " remaining"
                    : "RETAINED in Queue Lot #" + lot.getLotId() + ": " + remaining + " units untouched";
            trace.add(note);

            LotConsumptionStepDto step = new LotConsumptionStepDto();
            step.setOrderIndex(stepIndex++);
            step.setLotId(lot.getLotId());
            step.setPurchaseDate(lot.getPurchaseDate());
            step.setOriginalQuantity(lot.getPurchasedQuantity());
            step.setAvailableBeforeIssue(avail);
            step.setIssuedQuantity(issued);
            step.setRemainingQuantity(remaining);
            step.setUnitPrice(lot.getUnitPurchasePrice());
            step.setStepIssueCost(stepCost);
            step.setClosingValue(closingVal);
            step.setOperationNote(note);
            steps.add(step);
        }

        ValuationResultDto result = new ValuationResultDto();
        result.setMethod("FIFO");
        result.setDataStructure("java.util.Queue (LinkedList)");
        result.setItemId(item.getItemId());
        result.setItemName(item.getItemName());
        result.setRequestedIssueQuantity(requestedIssueQty);
        result.setTotalOriginalQuantity(totalOriginalQty);
        result.setTotalOriginalCost(totalOriginalCost);
        result.setTotalIssueCost(totalIssueCost);
        result.setClosingStockQuantity(closingQty);
        result.setClosingStockValue(totalClosingValue);
        result.setSteps(steps);
        result.setAlgorithmTrace(trace);
        return result;
    }

    /**
     * Independent LIFO Valuation on an item's original purchase lot snapshot using java.util.Stack.
     * Does not mutate database inventory.
     */
    public ValuationResultDto simulateLifoWithStack(
            Item item,
            List<PurchaseLot> chronologicalLots,
            int requestedIssueQty,
            boolean useRemainingSnapshot
    ) {
        if (requestedIssueQty < 0) {
            throw new IllegalArgumentException("Requested issue quantity cannot be negative.");
        }

        Stack<PurchaseLot> stack = new Stack<>();
        List<String> trace = new ArrayList<>();

        int totalOriginalQty = 0;
        BigDecimal totalOriginalCost = BigDecimal.ZERO;

        for (PurchaseLot lot : chronologicalLots) {
            int qty = useRemainingSnapshot ? lot.getRemainingQuantity() : lot.getPurchasedQuantity();
            if (qty <= 0 && useRemainingSnapshot) {
                continue;
            }
            PurchaseLot copy = cloneLotWithQty(lot, qty);
            stack.push(copy);
            totalOriginalQty += qty;
            totalOriginalCost = totalOriginalCost.add(copy.getUnitPurchasePrice().multiply(BigDecimal.valueOf(qty)));
            trace.add("PUSH Lot #" + copy.getLotId() + " (" + copy.getPurchaseDate() + "): "
                    + qty + " units @ " + copy.getUnitPurchasePrice());
        }

        if (requestedIssueQty > totalOriginalQty) {
            throw new IllegalArgumentException(
                    "Requested issue quantity (" + requestedIssueQty + ") exceeds total available units (" + totalOriginalQty + ")."
            );
        }

        int remainingToIssue = requestedIssueQty;
        BigDecimal totalIssueCost = BigDecimal.ZERO;
        BigDecimal totalClosingValue = BigDecimal.ZERO;
        int closingQty = 0;
        List<LotConsumptionStepDto> steps = new ArrayList<>();
        int stepIndex = 1;

        while (!stack.isEmpty()) {
            PurchaseLot lot = stack.pop();
            int avail = lot.getRemainingQuantity();
            int issued = Math.min(avail, remainingToIssue);
            int remaining = avail - issued;
            remainingToIssue -= issued;

            BigDecimal stepCost = lot.getUnitPurchasePrice().multiply(BigDecimal.valueOf(issued));
            BigDecimal closingVal = lot.getUnitPurchasePrice().multiply(BigDecimal.valueOf(remaining));

            totalIssueCost = totalIssueCost.add(stepCost);
            totalClosingValue = totalClosingValue.add(closingVal);
            closingQty += remaining;

            String note = issued > 0
                    ? "POP Lot #" + lot.getLotId() + ": issued " + issued + " units, " + remaining + " remaining"
                    : "RETAINED in Stack Lot #" + lot.getLotId() + ": " + remaining + " units untouched";
            trace.add(note);

            LotConsumptionStepDto step = new LotConsumptionStepDto();
            step.setOrderIndex(stepIndex++);
            step.setLotId(lot.getLotId());
            step.setPurchaseDate(lot.getPurchaseDate());
            step.setOriginalQuantity(lot.getPurchasedQuantity());
            step.setAvailableBeforeIssue(avail);
            step.setIssuedQuantity(issued);
            step.setRemainingQuantity(remaining);
            step.setUnitPrice(lot.getUnitPurchasePrice());
            step.setStepIssueCost(stepCost);
            step.setClosingValue(closingVal);
            step.setOperationNote(note);
            steps.add(step);
        }

        ValuationResultDto result = new ValuationResultDto();
        result.setMethod("LIFO");
        result.setDataStructure("java.util.Stack");
        result.setItemId(item.getItemId());
        result.setItemName(item.getItemName());
        result.setRequestedIssueQuantity(requestedIssueQty);
        result.setTotalOriginalQuantity(totalOriginalQty);
        result.setTotalOriginalCost(totalOriginalCost);
        result.setTotalIssueCost(totalIssueCost);
        result.setClosingStockQuantity(closingQty);
        result.setClosingStockValue(totalClosingValue);
        result.setSteps(steps);
        result.setAlgorithmTrace(trace);
        return result;
    }

    /**
     * Independent FIFO vs LIFO comparison on the same original purchase snapshot.
     */
    public ValuationComparisonDto compareMethods(Item item, List<PurchaseLot> chronologicalLots, int requestedIssueQty) {
        ValuationResultDto fifo = simulateFifoWithQueue(item, chronologicalLots, requestedIssueQty, false);
        ValuationResultDto lifo = simulateLifoWithStack(item, chronologicalLots, requestedIssueQty, false);

        ValuationComparisonDto dto = new ValuationComparisonDto();
        dto.setItemId(item.getItemId());
        dto.setItemName(item.getItemName());
        dto.setEvaluatedIssueQuantity(requestedIssueQty);
        dto.setFifoResult(fifo);
        dto.setLifoResult(lifo);
        dto.setIssueCostDifference(lifo.getTotalIssueCost().subtract(fifo.getTotalIssueCost()));
        dto.setClosingValueDifference(fifo.getClosingStockValue().subtract(lifo.getClosingStockValue()));
        return dto;
    }

    private PurchaseLot cloneLotWithQty(PurchaseLot src, int effectiveQty) {
        PurchaseLot copy = new PurchaseLot();
        copy.setLotId(src.getLotId());
        copy.setItemId(src.getItemId());
        copy.setItemName(src.getItemName());
        copy.setPurchaseDate(src.getPurchaseDate());
        copy.setPurchasedQuantity(src.getPurchasedQuantity());
        copy.setUnitPurchasePrice(src.getUnitPurchasePrice());
        copy.setTotalPurchaseCost(src.getTotalPurchaseCost());
        copy.setRemainingQuantity(effectiveQty);
        return copy;
    }
}

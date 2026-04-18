import { IAgentConfig, ICSMetrics, ITSMetrics } from "../types/agent.types";

/**
 * Calculate CS Agent Incentive with Target-based Logic
 * Incentive is only calculated on orders/amount exceeding the target
 */
export function calculateCSIncentive(
  config: IAgentConfig,
  totalOrders: number,
  totalAmount: number,
): number {
  const targetOrders = config.monthly_target.confirmed_orders;
  const targetSalesAmount = config.monthly_target.sales_amount;

  // Determine which target to use (orders takes priority over sales amount)
  // If target orders is set, use it; otherwise fall back to sales amount
  if (targetOrders > 0) {
    // Use orders target (priority)
    const extraOrders = Math.max(0, totalOrders - targetOrders);

    if (config.incentive.type === "percentage") {
      // For percentage, calculate extraAmount proportionally
      const avgOrderValue = totalOrders > 0 ? totalAmount / totalOrders : 0;
      const extraAmount = extraOrders * avgOrderValue;
      return (extraAmount * config.incentive.value) / 100;
    } else {
      // Flat rate per extra order
      return extraOrders * config.incentive.value;
    }
  } else if (targetSalesAmount > 0) {
    // Use sales amount target
    const extraAmount = Math.max(0, totalAmount - targetSalesAmount);

    if (config.incentive.type === "percentage") {
      return (extraAmount * config.incentive.value) / 100;
    } else {
      // Flat rate: Calculate based on number of extra orders
      const extraOrders = Math.max(0, totalOrders - targetOrders);
      return extraOrders * config.incentive.value;
    }
  }

  // No target set, calculate on full amount
  if (config.incentive.type === "percentage") {
    return (totalAmount * config.incentive.value) / 100;
  } else {
    return totalOrders * config.incentive.value;
  }
}

/**
 * Calculate TS Agent Incentive with Target-based Logic
 * Incentive is only calculated on orders/amount exceeding the target
 */
export function calculateTSIncentive(
  config: IAgentConfig,
  totalOrders: number,
  totalAmount: number,
): number {
  const targetOrders = config.monthly_target.confirmed_orders;
  const targetSalesAmount = config.monthly_target.sales_amount;

  // Determine which target to use (orders takes priority over sales amount)
  // If target orders is set, use it; otherwise fall back to sales amount
  if (targetOrders > 0) {
    // Use orders target (priority)
    const extraOrders = Math.max(0, totalOrders - targetOrders);

    if (config.incentive.type === "percentage") {
      // For percentage, calculate extraAmount proportionally
      const avgOrderValue = totalOrders > 0 ? totalAmount / totalOrders : 0;
      const extraAmount = extraOrders * avgOrderValue;
      return (extraAmount * config.incentive.value) / 100;
    } else {
      // Flat rate per extra order
      return extraOrders * config.incentive.value;
    }
  } else if (targetSalesAmount > 0) {
    // Use sales amount target
    const extraAmount = Math.max(0, totalAmount - targetSalesAmount);

    if (config.incentive.type === "percentage") {
      return (extraAmount * config.incentive.value) / 100;
    } else {
      // Flat rate: Calculate based on number of extra orders
      const extraOrders = Math.max(0, totalOrders - targetOrders);
      return extraOrders * config.incentive.value;
    }
  }

  // No target set, calculate on full amount
  if (config.incentive.type === "percentage") {
    return (totalAmount * config.incentive.value) / 100;
  } else {
    return totalOrders * config.incentive.value;
  }
}

/**
 * Calculate Return Penalty
 * Only applies to excess returns beyond the limit
 * e.g., if limit is 15% and actual is 25%, penalty applies to (25%-15%)=10% of confirmed orders
 */
export function calculateReturnPenalty(
  config: IAgentConfig,
  confirmedOrders: number,
  returnedOrders: number,
): number {
  if (confirmedOrders === 0) return 0;

  const returnPercentage = (returnedOrders / confirmedOrders) * 100;

  if (returnPercentage > config.return_limit.max_percentage) {
    const excessPercentage =
      returnPercentage - config.return_limit.max_percentage;
    const excessOrders = Math.ceil((excessPercentage / 100) * confirmedOrders);
    return excessOrders * config.return_limit.penalty_per_parcel;
  }

  return 0;
}

/**
 * Calculate Return Percentage
 */
export function calculateReturnPercentage(
  confirmedOrders: number,
  returnedOrders: number,
): number {
  if (confirmedOrders === 0) return 0;
  return Number(((returnedOrders / confirmedOrders) * 100).toFixed(2));
}

/**
 * Calculate Shipping Deduction
 * Only applies to excess returns beyond the limit
 * e.g., if limit is 15% and actual is 25%, shipping deduction applies to (25%-15%)=10% of confirmed orders
 */
export function calculateShippingDeduction(
  config: IAgentConfig,
  confirmedOrders: number,
  returnedOrders: number,
): number {
  if (confirmedOrders === 0) return 0;

  const returnPercentage = (returnedOrders / confirmedOrders) * 100;

  // Only deduct shipping for excess returns beyond the limit
  if (returnPercentage > config.return_limit.max_percentage) {
    const excessPercentage =
      returnPercentage - config.return_limit.max_percentage;
    const excessOrders = Math.ceil((excessPercentage / 100) * confirmedOrders);
    return excessOrders * config.shipping_deduction_per_order;
  }

  return 0;
}

/**
 * Calculate Final Net Payable
 */
export function calculateNetPayable(
  basicSalary: number,
  csIncentive: number,
  tsIncentive: number,
  csPenalty: number,
  tsPenalty: number,
  shippingDeduction: number,
): number {
  return (
    basicSalary +
    csIncentive +
    tsIncentive -
    csPenalty -
    tsPenalty -
    shippingDeduction
  );
}

/**
 * Calculate CS Metrics
 */
export function calculateCSMetrics(
  config: IAgentConfig,
  confirmedOrders: number,
  crossSellCount: number,
  crossSellAmount: number,
  returnCount: number,
): ICSMetrics {
  const returnPercentage = calculateReturnPercentage(
    confirmedOrders,
    returnCount,
  );
  const incentiveEarned = calculateCSIncentive(
    config,
    crossSellCount,
    crossSellAmount,
  );
  const shippingDeduction = calculateShippingDeduction(
    config,
    confirmedOrders,
    returnCount,
  );
  const penaltyDeducted = calculateReturnPenalty(
    config,
    confirmedOrders,
    returnCount,
  );
  const netCSIncentive = incentiveEarned - shippingDeduction - penaltyDeducted;

  // Generate breakdown
  const breakdown = generateCSBreakdown(
    config,
    confirmedOrders,
    crossSellCount,
    crossSellAmount,
    returnCount,
    returnPercentage,
    incentiveEarned,
    shippingDeduction,
    penaltyDeducted,
    netCSIncentive,
  );

  return {
    confirmed_orders: confirmedOrders,
    cross_sell_count: crossSellCount,
    cross_sell_amount: crossSellAmount,
    return_count: returnCount,
    return_percentage: returnPercentage,
    shipping_deduction: shippingDeduction,
    incentive_earned: incentiveEarned,
    penalty_deducted: penaltyDeducted,
    net_cs_incentive: netCSIncentive,
    breakdown,
  };
}

/**
 * Calculate TS Metrics
 */
export function calculateTSMetrics(
  config: IAgentConfig,
  confirmedOrders: number,
  upsellCount: number,
  upsellAmount: number,
  returnCount: number,
): ITSMetrics {
  const returnPercentage = calculateReturnPercentage(
    confirmedOrders,
    returnCount,
  );
  const incentiveEarned = calculateTSIncentive(
    config,
    upsellCount,
    upsellAmount,
  );
  const shippingDeduction = calculateShippingDeduction(
    config,
    confirmedOrders,
    returnCount,
  );
  const penaltyDeducted = calculateReturnPenalty(
    config,
    confirmedOrders,
    returnCount,
  );
  const netTSIncentive = incentiveEarned - penaltyDeducted - shippingDeduction;

  // Generate breakdown
  const breakdown = generateTSBreakdown(
    config,
    confirmedOrders,
    upsellCount,
    upsellAmount,
    returnCount,
    returnPercentage,
    incentiveEarned,
    shippingDeduction,
    penaltyDeducted,
    netTSIncentive,
  );

  return {
    confirmed_orders: confirmedOrders,
    upsell_count: upsellCount,
    upsell_amount: upsellAmount,
    return_count: returnCount,
    return_percentage: returnPercentage,
    shipping_deduction: shippingDeduction,
    incentive_earned: incentiveEarned,
    penalty_deducted: penaltyDeducted,
    net_ts_incentive: netTSIncentive,
    breakdown,
  };
}

/**
 * Count days in a date range
 */
export function countDaysInRange(startDate: Date, endDate: Date): number {
  const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays + 1; // Include both start and end dates
}

/**
 * Get month start and end dates
 */
export function getMonthDateRange(month: number, year: number) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59, 999);
  return { startDate, endDate };
}

/**
 * Generate CS Calculation Breakdown
 */
function generateCSBreakdown(
  config: IAgentConfig,
  confirmedOrders: number,
  crossSellCount: number,
  crossSellAmount: number,
  returnCount: number,
  returnPercentage: number,
  incentiveEarned: number,
  shippingDeduction: number,
  penaltyDeducted: number,
  netCSIncentive: number,
) {
  const breakdown = [];
  const targetOrders = config.monthly_target.confirmed_orders;
  const targetSalesAmount = config.monthly_target.sales_amount;
  const incentiveType = config.incentive.type;
  const incentiveValue = config.incentive.value;

  // Step 1: Total Orders
  breakdown.push({
    step: 1,
    description: "Total Confirmed Orders",
    result: confirmedOrders,
  });

  // Step 2: Target (orders takes priority)
  if (targetOrders > 0) {
    breakdown.push({
      step: 2,
      description: "Target Orders",
      result: targetOrders,
    });
    const extraOrders = Math.max(0, crossSellCount - targetOrders);
    breakdown.push({
      step: 3,
      description: "Extra Orders",
      calculation: `${crossSellCount} - ${targetOrders}`,
      result: extraOrders,
    });
  } else if (targetSalesAmount > 0) {
    breakdown.push({
      step: 2,
      description: "Target Sales Amount",
      result: `৳${targetSalesAmount.toLocaleString()}`,
    });
    breakdown.push({
      step: 3,
      description: "Total Sales Amount (excluding shipping)",
      result: `৳${crossSellAmount.toLocaleString()}`,
    });
    const extraAmount = Math.max(0, crossSellAmount - targetSalesAmount);
    breakdown.push({
      step: 4,
      description: "Extra Sales Amount",
      calculation: `৳${crossSellAmount.toLocaleString()} - ৳${targetSalesAmount.toLocaleString()}`,
      result: `৳${extraAmount.toLocaleString()}`,
    });
  }

  // Step: Incentive Calculation
  const incentiveStep = breakdown.length + 1;
  if (incentiveType === "percentage") {
    const extraAmount =
      targetOrders > 0
        ? (() => {
            const avgVal =
              crossSellCount > 0 ? crossSellAmount / crossSellCount : 0;
            return Math.max(0, crossSellCount - targetOrders) * avgVal;
          })()
        : targetSalesAmount > 0
          ? Math.max(0, crossSellAmount - targetSalesAmount)
          : crossSellAmount;
    breakdown.push({
      step: incentiveStep,
      description: `Incentive (${incentiveValue}% on extra sales)`,
      calculation: `৳${extraAmount.toLocaleString()} × ${incentiveValue}%`,
      result: `৳${incentiveEarned.toLocaleString()}`,
    });
  } else {
    const extraOrders = Math.max(0, crossSellCount - targetOrders);
    breakdown.push({
      step: incentiveStep,
      description: `Incentive (৳${incentiveValue} per extra order)`,
      calculation: `${extraOrders} × ৳${incentiveValue}`,
      result: `৳${incentiveEarned.toLocaleString()}`,
    });
  }

  // Step: Returns
  breakdown.push({
    step: breakdown.length + 1,
    description: "Return Count",
    result: returnCount,
  });

  breakdown.push({
    step: breakdown.length + 1,
    description: "Return Percentage",
    calculation: `(${returnCount} / ${confirmedOrders}) × 100`,
    result: `${returnPercentage.toFixed(2)}%`,
  });

  // Step: Excess Return % and orders
  if (returnPercentage > config.return_limit.max_percentage) {
    const excessPct = Number(
      (returnPercentage - config.return_limit.max_percentage).toFixed(2),
    );
    const excessOrders = Math.ceil((excessPct / 100) * confirmedOrders);
    breakdown.push({
      step: breakdown.length + 1,
      description: `Excess Return % (above ${config.return_limit.max_percentage}% limit)`,
      calculation: `${returnPercentage.toFixed(2)}% - ${config.return_limit.max_percentage}%`,
      result: `${excessPct}%`,
    });
    breakdown.push({
      step: breakdown.length + 1,
      description: "Excess Return Orders",
      calculation: `⌈(${excessPct}% / 100) × ${confirmedOrders}⌉`,
      result: excessOrders,
    });

    // Step: Shipping Deduction
    breakdown.push({
      step: breakdown.length + 1,
      description: `Shipping Deduction (৳${config.shipping_deduction_per_order} × ${excessOrders} excess orders)`,
      calculation: `৳${config.shipping_deduction_per_order} × ${excessOrders}`,
      result: `-৳${shippingDeduction.toLocaleString()}`,
    });

    // Step: Penalty
    breakdown.push({
      step: breakdown.length + 1,
      description: `Penalty (৳${config.return_limit.penalty_per_parcel} × ${excessOrders} excess orders)`,
      calculation: `৳${config.return_limit.penalty_per_parcel} × ${excessOrders}`,
      result: `-৳${penaltyDeducted.toLocaleString()}`,
    });
  } else {
    breakdown.push({
      step: breakdown.length + 1,
      description: "Shipping Deduction",
      result: `৳0 (within ${config.return_limit.max_percentage}% limit)`,
    });
    breakdown.push({
      step: breakdown.length + 1,
      description: "Penalty",
      result: `৳0 (within ${config.return_limit.max_percentage}% limit)`,
    });
  }

  // Step: Net Incentive
  breakdown.push({
    step: breakdown.length + 1,
    description: "Net CS Incentive",
    calculation: `৳${incentiveEarned.toLocaleString()} - ৳${shippingDeduction.toLocaleString()} - ৳${penaltyDeducted.toLocaleString()}`,
    result: `৳${netCSIncentive.toLocaleString()}`,
  });

  return breakdown;
}

/**
 * Generate TS Calculation Breakdown
 */
function generateTSBreakdown(
  config: IAgentConfig,
  confirmedOrders: number,
  upsellCount: number,
  upsellAmount: number,
  returnCount: number,
  returnPercentage: number,
  incentiveEarned: number,
  shippingDeduction: number,
  penaltyDeducted: number,
  netTSIncentive: number,
) {
  const breakdown = [];
  const targetOrders = config.monthly_target.confirmed_orders;
  const targetSalesAmount = config.monthly_target.sales_amount;
  const incentiveType = config.incentive.type;
  const incentiveValue = config.incentive.value;

  // Step 1: Total Orders
  breakdown.push({
    step: 1,
    description: "Total Confirmed Orders",
    result: confirmedOrders,
  });

  // Step 2: Target (orders takes priority)
  if (targetOrders > 0) {
    breakdown.push({
      step: 2,
      description: "Target Orders",
      result: targetOrders,
    });
    const extraOrders = Math.max(0, upsellCount - targetOrders);
    breakdown.push({
      step: 3,
      description: "Extra Orders",
      calculation: `${upsellCount} - ${targetOrders}`,
      result: extraOrders,
    });
  } else if (targetSalesAmount > 0) {
    breakdown.push({
      step: 2,
      description: "Target Sales Amount",
      result: `৳${targetSalesAmount.toLocaleString()}`,
    });
    breakdown.push({
      step: 3,
      description: "Total Sales Amount (excluding shipping)",
      result: `৳${upsellAmount.toLocaleString()}`,
    });
    const extraAmount = Math.max(0, upsellAmount - targetSalesAmount);
    breakdown.push({
      step: 4,
      description: "Extra Sales Amount",
      calculation: `৳${upsellAmount.toLocaleString()} - ৳${targetSalesAmount.toLocaleString()}`,
      result: `৳${extraAmount.toLocaleString()}`,
    });
  }

  // Step: Incentive Calculation
  const incentiveStep = breakdown.length + 1;
  if (incentiveType === "percentage") {
    const extraAmount =
      targetOrders > 0
        ? (() => {
            const avgVal = upsellCount > 0 ? upsellAmount / upsellCount : 0;
            return Math.max(0, upsellCount - targetOrders) * avgVal;
          })()
        : targetSalesAmount > 0
          ? Math.max(0, upsellAmount - targetSalesAmount)
          : upsellAmount;
    breakdown.push({
      step: incentiveStep,
      description: `Incentive (${incentiveValue}% on extra sales)`,
      calculation: `৳${extraAmount.toLocaleString()} × ${incentiveValue}%`,
      result: `৳${incentiveEarned.toLocaleString()}`,
    });
  } else {
    const extraOrders = Math.max(0, upsellCount - targetOrders);
    breakdown.push({
      step: incentiveStep,
      description: `Incentive (৳${incentiveValue} per extra order)`,
      calculation: `${extraOrders} × ৳${incentiveValue}`,
      result: `৳${incentiveEarned.toLocaleString()}`,
    });
  }

  // Step: Returns
  breakdown.push({
    step: breakdown.length + 1,
    description: "Return Count",
    result: returnCount,
  });

  breakdown.push({
    step: breakdown.length + 1,
    description: "Return Percentage",
    calculation: `(${returnCount} / ${confirmedOrders}) × 100`,
    result: `${returnPercentage.toFixed(2)}%`,
  });

  // Step: Excess Return % and orders
  if (returnPercentage > config.return_limit.max_percentage) {
    const excessPct = Number(
      (returnPercentage - config.return_limit.max_percentage).toFixed(2),
    );
    const excessOrders = Math.ceil((excessPct / 100) * confirmedOrders);
    breakdown.push({
      step: breakdown.length + 1,
      description: `Excess Return % (above ${config.return_limit.max_percentage}% limit)`,
      calculation: `${returnPercentage.toFixed(2)}% - ${config.return_limit.max_percentage}%`,
      result: `${excessPct}%`,
    });
    breakdown.push({
      step: breakdown.length + 1,
      description: "Excess Return Orders",
      calculation: `⌈(${excessPct}% / 100) × ${confirmedOrders}⌉`,
      result: excessOrders,
    });

    // Step: Shipping Deduction
    breakdown.push({
      step: breakdown.length + 1,
      description: `Shipping Deduction (৳${config.shipping_deduction_per_order} × ${excessOrders} excess orders)`,
      calculation: `৳${config.shipping_deduction_per_order} × ${excessOrders}`,
      result: `-৳${shippingDeduction.toLocaleString()}`,
    });

    // Step: Penalty
    breakdown.push({
      step: breakdown.length + 1,
      description: `Penalty (৳${config.return_limit.penalty_per_parcel} × ${excessOrders} excess orders)`,
      calculation: `৳${config.return_limit.penalty_per_parcel} × ${excessOrders}`,
      result: `-৳${penaltyDeducted.toLocaleString()}`,
    });
  } else {
    breakdown.push({
      step: breakdown.length + 1,
      description: "Shipping Deduction",
      result: `৳0 (within ${config.return_limit.max_percentage}% limit)`,
    });
    breakdown.push({
      step: breakdown.length + 1,
      description: "Penalty",
      result: `৳0 (within ${config.return_limit.max_percentage}% limit)`,
    });
  }

  // Step: Net Incentive
  breakdown.push({
    step: breakdown.length + 1,
    description: "Net TS Incentive",
    calculation: `৳${incentiveEarned.toLocaleString()} - ৳${shippingDeduction.toLocaleString()} - ৳${penaltyDeducted.toLocaleString()}`,
    result: `৳${netTSIncentive.toLocaleString()}`,
  });

  return breakdown;
}

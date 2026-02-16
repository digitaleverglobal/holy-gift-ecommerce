import { IAgentConfig, ICSMetrics, ITSMetrics } from "../types/agent.types";

/**
 * Calculate CS Agent Incentive
 */
export function calculateCSIncentive(
  config: IAgentConfig,
  crossSellAmount: number,
): number {
  if (config.incentive.type === "percentage") {
    return (crossSellAmount * config.incentive.value) / 100;
  } else {
    // flat rate per cross sell
    return config.incentive.value;
  }
}

/**
 * Calculate TS Agent Incentive
 */
export function calculateTSIncentive(
  config: IAgentConfig,
  upsellAmount: number,
): number {
  if (config.incentive.type === "percentage") {
    return (upsellAmount * config.incentive.value) / 100;
  } else {
    // flat rate per upsell
    return config.incentive.value;
  }
}

/**
 * Calculate Return Penalty
 */
export function calculateReturnPenalty(
  config: IAgentConfig,
  confirmedOrders: number,
  returnedOrders: number,
): number {
  if (confirmedOrders === 0) return 0;

  const returnPercentage = (returnedOrders / confirmedOrders) * 100;

  if (returnPercentage > config.return_limit.max_percentage) {
    return returnedOrders * config.return_limit.penalty_per_parcel;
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
 * Calculate Shipping Deduction for TS Agent
 */
export function calculateShippingDeduction(
  config: IAgentConfig,
  confirmedOrders: number,
): number {
  return confirmedOrders * config.shipping_deduction_per_order;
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
  const incentiveEarned = calculateCSIncentive(config, crossSellAmount);
  const penaltyDeducted = calculateReturnPenalty(
    config,
    confirmedOrders,
    returnCount,
  );
  const netCSIncentive = incentiveEarned - penaltyDeducted;

  return {
    confirmed_orders: confirmedOrders,
    cross_sell_count: crossSellCount,
    cross_sell_amount: crossSellAmount,
    return_count: returnCount,
    return_percentage: returnPercentage,
    incentive_earned: incentiveEarned,
    penalty_deducted: penaltyDeducted,
    net_cs_incentive: netCSIncentive,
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
  const incentiveEarned = calculateTSIncentive(config, upsellAmount);
  const shippingDeduction = calculateShippingDeduction(config, confirmedOrders);
  const penaltyDeducted = calculateReturnPenalty(
    config,
    confirmedOrders,
    returnCount,
  );
  const netTSIncentive = incentiveEarned - penaltyDeducted - shippingDeduction;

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

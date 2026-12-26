/*
 * Ad Profit Calculator: the calculations.
 * No page access in this file, so every formula can be tested on its own.
 * Rates are fractions: 0.06 means 6%.
 */
(function (root) {
  'use strict';

  /* What one order leaves after refunds, product, delivery and payment fees, before advertising. */
  function breakdown(input) {
    var kept = 1 - input.refundRate;
    var refunds = input.orderValue * input.refundRate;
    var product = input.returnsResold ? input.productCost * kept : input.productCost;
    var fees = input.orderValue * input.paymentFeeRate;
    return {
      orderValue: input.orderValue,
      refunds: refunds,
      product: product,
      delivery: input.deliveryCost,
      fees: fees,
      contribution: input.orderValue - refunds - product - input.deliveryCost - fees
    };
  }

  function divide(a, b) {
    return b > 0 ? a / b : null;
  }

  function statusOf(result, input) {
    if (result.contribution <= 0) return 'no-margin';
    if (input.adSpend === 0) return 'planning';
    if (Math.abs(result.profit) < 0.005) return 'break-even';
    if (result.profit < 0) return 'loss';
    if (result.targetCpa <= 0 || result.cpa > result.targetCpa) return 'below-target';
    return 'on-target';
  }

  function calculate(input) {
    var parts = breakdown(input);
    var targetCpa = parts.contribution - input.orderValue * input.targetMargin;
    var result = {
      parts: parts,
      contribution: parts.contribution,
      breakEvenRoas: divide(input.orderValue, parts.contribution),
      targetCpa: targetCpa,
      targetRoas: divide(input.orderValue, targetCpa),
      cpa: divide(input.adSpend, input.orders),
      roas: divide(input.orderValue * input.orders, input.adSpend),
      profit: parts.contribution * input.orders - input.adSpend,
      reportedRoas: null,
      reportingGap: null
    };
    result.profitPerOrder = divide(result.profit, input.orders);
    if (input.orders === 0) result.profitPerOrder = null;
    if (input.reportedOrders !== null && input.reportedOrders !== undefined) {
      result.reportedRoas = divide(input.orderValue * input.reportedOrders, input.adSpend);
      if (input.orders > 0) result.reportingGap = (input.reportedOrders - input.orders) / input.orders;
    }
    result.status = statusOf(result, input);
    return result;
  }

  function withChange(input, change) {
    var copy = {};
    Object.keys(input).forEach(function (key) { copy[key] = input[key]; });
    Object.keys(change).forEach(function (key) { copy[key] = change[key]; });
    return copy;
  }

  /* Improve one number by 10% at a time and rank the changes by the profit they add. */
  function levers(input) {
    var base = calculate(input).profit;
    var changes = [
      { id: 'orderValue', change: { orderValue: input.orderValue * 1.1 } },
      { id: 'productCost', change: { productCost: input.productCost * 0.9 } },
      { id: 'deliveryCost', change: { deliveryCost: input.deliveryCost * 0.9 } },
      { id: 'refundRate', change: { refundRate: input.refundRate * 0.9 } }
    ];
    if (input.adSpend > 0) changes.push({ id: 'cpa', change: { orders: input.orders / 0.9 } });
    return changes.map(function (item) {
      return { id: item.id, gain: calculate(withChange(input, item.change)).profit - base };
    }).sort(function (a, b) { return b.gain - a.gain; });
  }

  /* Returns an object of field name to message. An empty object means the input is usable. */
  function validate(input) {
    var errors = {};
    ['productCost', 'deliveryCost', 'adSpend', 'orders'].forEach(function (name) {
      if (!isFinite(input[name]) || input[name] < 0) errors[name] = 'Enter 0 or more.';
    });
    if (!isFinite(input.orderValue) || input.orderValue <= 0) errors.orderValue = 'Enter a value above 0.';
    ['paymentFeeRate', 'refundRate', 'targetMargin'].forEach(function (name) {
      if (!isFinite(input[name]) || input[name] < 0 || input[name] > 1) errors[name] = 'Enter 0 to 100.';
    });
    if (input.reportedOrders !== null && (!isFinite(input.reportedOrders) || input.reportedOrders < 0)) {
      errors.reportedOrders = 'Enter 0 or more, or leave it empty.';
    }
    return errors;
  }

  root.AdProfit = { calculate: calculate, levers: levers, validate: validate };
})(typeof window !== 'undefined' ? window : this);

/* Open tests/index.html in a browser to run these. The expected values were worked out separately from the code. */
(function () {
  'use strict';
  var api = window.AdProfit;
  var results = [];

  function example(change) {
    var input = {
      orderValue: 48, productCost: 17, deliveryCost: 4.5, paymentFeeRate: 0.029, refundRate: 0.06,
      returnsResold: true, adSpend: 1200, orders: 62, reportedOrders: 78, targetMargin: 0.1
    };
    Object.keys(change || {}).forEach(function (key) { input[key] = change[key]; });
    return input;
  }

  function test(name, run) {
    try { run(); results.push({ name: name, ok: true }); }
    catch (error) { results.push({ name: name + ': ' + error.message, ok: false }); }
  }
  function near(actual, expected) {
    if (typeof actual !== 'number' || Math.abs(actual - expected) > 0.0005) throw new Error('expected ' + expected + ', got ' + actual);
  }
  function same(actual, expected) {
    if (actual !== expected) throw new Error('expected ' + expected + ', got ' + actual);
  }

  test('An order leaves 23.248 before advertising', function () { near(api.calculate(example()).contribution, 23.248); });
  test('Break-even ROAS is order value divided by what is left', function () { near(api.calculate(example()).breakEvenRoas, 2.0647); });
  test('Target ROAS includes the wanted margin', function () { near(api.calculate(example()).targetRoas, 2.6019); });
  test('Cost per order and ROAS use store orders', function () {
    var r = api.calculate(example());
    near(r.cpa, 19.3548);
    near(r.roas, 2.48);
  });
  test('Profit after ads', function () { near(api.calculate(example()).profit, 241.376); });
  test('Reported ROAS and gap use platform orders', function () {
    var r = api.calculate(example());
    near(r.reportedRoas, 3.12);
    near(r.reportingGap, 0.2581);
  });
  test('Spending exactly the break-even amount gives zero profit', function () {
    near(api.calculate(example({ adSpend: 23.248 * 62 })).profit, 0);
  });
  test('Returned products that cannot be resold cost the full product price', function () {
    near(api.calculate(example({ returnsResold: false })).contribution, 22.228);
  });
  test('Status: profitable but below target', function () { same(api.calculate(example()).status, 'below-target'); });
  test('Status: on target', function () { same(api.calculate(example({ orders: 75 })).status, 'on-target'); });
  test('Status: loss', function () { same(api.calculate(example({ orders: 40 })).status, 'loss'); });
  test('Status: break-even is not called profitable', function () {
    same(api.calculate(example({ orderValue: 50, productCost: 25, deliveryCost: 0, paymentFeeRate: 0, refundRate: 0, adSpend: 1000, orders: 40 })).status, 'break-even');
  });
  test('Status: no margin', function () {
    var r = api.calculate(example({ productCost: 60 }));
    same(r.status, 'no-margin');
    same(r.breakEvenRoas, null);
  });
  test('No orders: a loss equal to the spend, without dividing by zero', function () {
    var r = api.calculate(example({ orders: 0 }));
    same(r.status, 'loss');
    same(r.cpa, null);
    near(r.profit, -1200);
  });
  test('No ad spend: planning mode', function () {
    var r = api.calculate(example({ adSpend: 0, orders: 0 }));
    same(r.status, 'planning');
    same(r.roas, null);
  });
  test('Changes are ranked by added profit', function () {
    var list = api.levers(example());
    same(list.map(function (l) { return l.id; }).join(), 'orderValue,cpa,productCost,deliveryCost,refundRate');
    near(list[0].gain, 271.1136);
    near(list[1].gain, 160.1529);
    near(list[2].gain, 99.076);
  });
  test('Without ad spend, advertising cost is not suggested as a change', function () {
    same(api.levers(example({ adSpend: 0 })).some(function (l) { return l.id === 'cpa'; }), false);
  });
  test('Invalid values are named', function () {
    var errors = api.validate(example({ orderValue: 0, refundRate: 1.2, orders: NaN, reportedOrders: -1 }));
    same(Object.keys(errors).sort().join(), 'orderValue,orders,refundRate,reportedOrders');
  });
  test('The optional field can stay empty', function () {
    same(Object.keys(api.validate(example({ reportedOrders: null }))).length, 0);
    same(api.calculate(example({ reportedOrders: null })).reportedRoas, null);
  });

  var passed = results.filter(function (r) { return r.ok; }).length;
  document.getElementById('total').textContent = passed + ' of ' + results.length + ' passed';
  results.forEach(function (r) {
    var item = document.createElement('li');
    item.textContent = (r.ok ? 'PASS ' : 'FAIL ') + r.name;
    document.getElementById('list').appendChild(item);
  });
})();

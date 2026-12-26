/* Ad Profit Calculator: reads the form, runs the calculations and writes the result to the page. */
(function () {
  'use strict';

  var form = document.getElementById('calculator');
  var resultBox = document.getElementById('result');
  var notice = document.getElementById('notice');
  var copyButton = document.getElementById('copy');
  var copyStatus = document.getElementById('copy-status');
  var numberFields = ['orderValue', 'productCost', 'deliveryCost', 'adSpend', 'orders'];
  var percentFields = ['paymentFeeRate', 'refundRate', 'targetMargin'];
  var summary = '';

  var leverText = {
    orderValue: 'Raise the average order value by 10%, with the same number of orders',
    productCost: 'Cut the product cost by 10%',
    deliveryCost: 'Cut the delivery cost by 10%',
    refundRate: 'Cut the refund rate by a tenth',
    cpa: 'Cut the advertising cost per order by 10%, with the same budget'
  };

  function field(name) { return form.elements[name]; }

  function readNumber(name) {
    var raw = field(name).value.trim();
    return raw === '' ? NaN : Number(raw);
  }

  function readForm() {
    var input = { returnsResold: field('returnsResold').checked };
    numberFields.forEach(function (name) { input[name] = readNumber(name); });
    percentFields.forEach(function (name) { input[name] = readNumber(name) / 100; });
    var reported = field('reportedOrders');
    input.reportedOrders = reported.value.trim() === '' && !reported.validity.badInput ? null : readNumber('reportedOrders');
    return input;
  }

  function money(value) {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency', currency: field('currency').value, currencyDisplay: 'narrowSymbol'
    }).format(Math.abs(value) < 0.005 ? 0 : value);
  }

  function ratio(value) { return value === null ? 'Not available' : value.toFixed(2); }
  function percent(value) { return Math.round(value * 100) + '%'; }
  function put(id, text) { document.getElementById(id).textContent = text; }

  function showErrors(errors) {
    numberFields.concat(percentFields, 'reportedOrders').forEach(function (name) {
      var message = errors[name] || '';
      put(name + '-error', message);
      if (message) field(name).setAttribute('aria-invalid', 'true');
      else field(name).removeAttribute('aria-invalid');
    });
  }

  function verdict(input, result) {
    switch (result.status) {
      case 'no-margin':
        return ['No room for advertising',
          'An order leaves nothing to pay for advertising. Fix the price, product cost, delivery or refunds first.'];
      case 'planning':
        return ['Your limit before you spend',
          'Pay less than ' + money(result.contribution) + ' in advertising per order to make a profit.'];
      case 'loss':
        return ['Advertising is losing money',
          (result.cpa === null
            ? 'The budget has produced no orders so far.'
            : 'You pay ' + money(result.cpa) + ' per order and each order leaves ' + money(result.contribution) + '.')
          + ' The loss is ' + money(-result.profit) + ' in this period.'];
      case 'break-even':
        return ['Advertising only breaks even',
          'You pay ' + money(result.cpa) + ' per order and each order leaves the same amount, so no profit is left.'];
      case 'below-target':
        return ['Profitable, but below your target',
          result.targetCpa > 0
            ? 'Bring the cost per order from ' + money(result.cpa) + ' down to ' + money(result.targetCpa) + ' to reach your target margin.'
            : 'Your target margin is higher than an order can leave, even without advertising.'];
      default:
        return ['Profitable and on target',
          'Each order costs ' + money(result.cpa) + ' in advertising. You can pay up to ' + money(result.targetCpa) + ' and still reach your target.'];
    }
  }

  function reportingText(input, result) {
    if (result.reportedRoas === null || result.reportingGap === null) return '';
    if (Math.abs(result.reportingGap) < 0.005) return 'The ad platform and your store report the same number of orders.';
    return 'The ad platform reports ' + percent(Math.abs(result.reportingGap)) +
      (result.reportingGap > 0 ? ' more' : ' fewer') + ' orders than your store. It shows a ROAS of ' +
      ratio(result.reportedRoas) + '. Your store orders give ' + ratio(result.roas) + '.';
  }

  function renderLevers(input, result) {
    var list = document.getElementById('levers');
    var section = document.getElementById('levers-section');
    list.textContent = '';
    var useful = input.orders > 0 ? window.AdProfit.levers(input).filter(function (item) { return item.gain > 0.005; }) : [];
    section.hidden = useful.length === 0;
    useful.forEach(function (item) {
      var row = document.createElement('li');
      var gain = document.createElement('strong');
      gain.textContent = '+' + money(item.gain);
      row.appendChild(document.createTextNode(leverText[item.id] + ': '));
      row.appendChild(gain);
      list.appendChild(row);
    });
  }

  function render() {
    var input = readForm();
    var errors = window.AdProfit.validate(input);
    var valid = Object.keys(errors).length === 0;
    showErrors(errors);
    copyStatus.textContent = '';
    resultBox.hidden = !valid;
    notice.hidden = valid;
    if (!valid) return;

    var result = window.AdProfit.calculate(input);
    var words = verdict(input, result);
    var hasMargin = result.contribution > 0;
    document.getElementById('verdict').className = 'verdict ' + result.status;
    put('verdict-title', words[0]);
    put('verdict-text', words[1]);
    put('break-even-cpa', hasMargin ? money(result.contribution) : 'None');
    put('break-even-roas', hasMargin ? ratio(result.breakEvenRoas) : 'Not possible');
    put('cpa', result.cpa === null ? 'No orders yet' : money(result.cpa));
    put('roas', result.roas === null ? 'No ad spend' : ratio(result.roas));
    put('target-roas', result.targetRoas === null ? 'Not possible' : ratio(result.targetRoas));
    put('profit', money(result.profit));

    put('row-value', money(result.parts.orderValue));
    put('row-refunds', money(-result.parts.refunds));
    put('row-product', money(-result.parts.product));
    put('row-delivery', money(-result.parts.delivery));
    put('row-fees', money(-result.parts.fees));
    put('row-contribution', money(result.contribution));
    put('row-ads', result.cpa === null ? 'No orders yet' : money(-result.cpa));
    put('row-profit', result.profitPerOrder === null ? 'No orders yet' : money(result.profitPerOrder));

    var gap = reportingText(input, result);
    put('reporting', gap);
    document.getElementById('reporting-section').hidden = gap === '';
    renderLevers(input, result);

    summary = [
      'Ad Profit Calculator',
      words[0] + '. ' + words[1],
      'Break-even cost per order: ' + (hasMargin ? money(result.contribution) : 'none'),
      'Break-even ROAS: ' + (hasMargin ? ratio(result.breakEvenRoas) : 'not possible'),
      'Current ROAS from store orders: ' + (result.roas === null ? 'no ad spend' : ratio(result.roas)),
      'Profit after advertising, before fixed costs: ' + money(result.profit),
      gap
    ].filter(Boolean).join('\n');
  }

  copyButton.addEventListener('click', function () {
    var done = function () { copyStatus.textContent = 'Summary copied.'; };
    var failed = function () { copyStatus.textContent = 'Your browser blocked copying. Select the text and copy it by hand.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(summary).then(done, failed);
    else failed();
  });

  form.addEventListener('submit', function (event) { event.preventDefault(); });
  form.addEventListener('input', render);
  form.addEventListener('reset', function () { setTimeout(render, 0); });
  render();
})();

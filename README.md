# Ad Profit Calculator

A free web tool that shows an eCommerce owner whether advertising makes money, the most they can pay for an order and which change would add the most profit.

**[Open the live calculator](https://sanwarhshuvo.github.io/ad-profit-calculator/)**

**Status:** version 1.1, December 2026. Ready to use. It opens with example numbers that you replace with your own.

## The problem

Ad platforms report return on ad spend (ROAS). ROAS leaves out product cost, delivery, payment fees and refunds, so a campaign can look strong and still lose money on every order.

## What it tells you

- **Break-even ROAS and cost per order:** the exact limit for your own margins.
- **Profit after ads:** based on the orders in your store, not the orders a platform claims.
- **Reporting gap:** how far the ad platform's order count is from your store's.
- **Best next change:** order value, product cost, delivery, refunds or cost per order, ranked by the profit each one adds.

## How it is built

- Coded with Claude. The formulas are written out below and tested, so you can check the result and not only trust it.
- Plain JavaScript, HTML and CSS. No libraries, no build step, no cookies and no analytics.
- Everything runs in the browser. The numbers are never sent anywhere.
- The formulas live in [`src/calculator.js`](src/calculator.js), separate from the page code in [`src/app.js`](src/app.js), so they can be tested alone.
- [Run the tests](https://sanwarhshuvo.github.io/ad-profit-calculator/tests/) in your browser. The expected values were worked out separately from the code.
- Keyboard and screen reader support, clear error messages and a layout that works on a phone.

## The formulas

| Result | Formula |
| --- | --- |
| Left before advertising | order value - refunds - product cost - delivery - payment fees |
| Break-even cost per order | the amount left before advertising |
| Break-even ROAS | order value / amount left before advertising |
| Target ROAS | order value / (amount left before advertising - wanted profit) |
| Profit after ads | amount left before advertising x orders - ad spend |

Refunded orders lose their revenue. Delivery and payment fees are still paid, and the product cost is recovered only when the product can be sold again. Fixed costs such as salaries, rent and software are not included.

## Run it on your own computer

Click **Code**, then **Download ZIP**, unzip it and open `index.html`.

## Related

If GA4 or Google Ads and the store disagree, find the cause with the [GA4 and GTM Tracking Audit Kit](https://github.com/sanwarHshuvo/ga4-gtm-tracking-audit-kit). For Meta Ads, first check that the browser and server events share the same event name and event ID, or one sale can be counted twice. To decide what to do first, use the [Brand and Growth Clarity Kit](https://github.com/sanwarHshuvo/brand-growth-clarity-kit).

## Want your numbers checked for you?

[Send a project brief](https://www.sanwarhshuvo.com/contact-us/) with your store link, your 90-day goal and what stands in the way.

## License and contact

Free to use and adapt under the [MIT License](LICENSE).

Designed by **Sanwar H Shuvo**, Business Development, Brand Strategy & Growth Expert.
[Website](https://www.sanwarhshuvo.com/) · [LinkedIn](https://www.linkedin.com/in/sanwarhshuvo/)

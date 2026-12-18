# Money Playground

By Jeffrey Dyer · [Try the first paycheque challenge](https://coolcode.ca/moneyplayground/)

<!-- coolcode:guide -->
Start with the bike repair. The year ends with $160 but May comes up $120 short. Lower subscriptions from $100 to $76 a month and check May again. Then try depositing the $24 difference each month and compare the result with its purchasing power.
<!-- /coolcode:guide -->

## Three challenges

Each example starts with two equal take-home cheques every month, a cash balance, regular costs and one unexpected bill. All amounts are fictional Canadian dollars. Move the slider in whole dollars or type a monthly amount with cents. Select any month to see the arithmetic. Open **Edit pay, costs & timing** to try a different start. The yellow marks stay with the original example and the table shows every cash flow.

- [Bike repair](https://coolcode.ca/moneyplayground/?scene=bike) starts with $100. Two $1,125 cheques less $2,110 of other bills and $100 of subscriptions leave $40 each month. A $420 repair makes May the first short month. A $76 bill lands exactly on zero that month. At $76.01, May is five cents short.
- [First move](https://coolcode.ca/moneyplayground/?scene=move) leaves a $180 gap when the van is due in March. Try moving the one-time bill to June and check if the parking cost still needs to change.
- [Broken laptop](https://coolcode.ca/moneyplayground/?scene=laptop) starts with a September replacement expense. See why $54.44 a month works for the phone and internet bill while $54.45 does not.

**Reveal the limit** finds the highest constant bill that keeps every closing balance at or above zero. If even a zero bill falls short, it shows how much additional cash would have to be available at the start. **Reset** restores just the challenge. Selecting a new example starts both experiments over. Print includes the monthly ledger and the savings assumptions.

## Method and learning resources

The budget uses integer cents. Let cash before the year be B, pay per cheque be P, regular costs excluding the chosen bill be C, the chosen bill be X, and the one-time expense be E in month M. Closing cash in month k is `B + k × (2P − C − X) − E × [k ≥ M]`. Negative balances carry forward without interest or fees. To find the limit, evaluate every month with X set to zero. Divide each balance by its month number, take the smallest value and round down to cents. A negative limit means no nonnegative bill works. The model cannot tell whether a payment due before payday clears.

The savings lab is independent of the challenge. Copying the difference between the starting bill and a smaller bill sets the deposit amount once. It does not move funds or change any monthly closing balance. Each month, the prior balance earns one twelfth of the nominal annual interest rate, then the deposit is added. To express the result in today’s dollars, divide the ending balance by `(1 + annual inflation)^years` with the rate as a decimal. Only displayed amounts are rounded. At $24 a month for ten years with 4% annual interest and 2% inflation, the $2,880 of deposits grow to $3,534.00, equivalent to $2,899.11 in today’s dollars. All rates are hypothetical. No taxes, fees or changing rates are modelled.

The [Financial Consumer Agency of Canada budgeting guide](https://www.canada.ca/en/financial-consumer-agency/services/make-budget.html) and [compound interest explanation](https://www.canada.ca/en/financial-consumer-agency/services/banking/bank-accounts/savings-account.html) cover the concepts. Their examples may use different deposit timing or rounding. For observed past price changes, see the [Bank of Canada inflation calculator](https://www.bankofcanada.ca/rates/related/inflation-calculator/). External sites open only when followed. This educational model uses no publisher data or financial accounts.

## Privacy

Inputs stay in the tab and are excluded from links, storage and analytics. Only the named fictional scenario is read from the query string. The shared CoolCode counter receives the tool ID. Printed or saved copies contain the current results. No API keys, uploads, account, remote calculator or scheduled data collection are needed.

## Expand or customize

Edit [web/config.mjs](web/config.mjs). To add an example, append an object to `scenarios` such as

```js
{id:'music', title:'Music lesson', expense:'Instrument repair', bill:'Lessons',
 opening:200, pay:900, other:1650, cost:120, surprise:400, month:4}
```

Use a unique lowercase URL-safe ID, nonnegative dollar amounts to two decimal places and an integer month from 1 to 12. The first scenario is the default. Preserve old IDs so existing links keep working. The scene links and inputs are generated from the list. Change `lab` to adjust the savings example or `limits` for limits and initial slider range. Keep values small enough for exact integer-cent budget arithmetic. If changing limits, check the largest possible result on a phone. Test the new example at its limit and one cent higher. Update the README and guide if the worked numbers change.

This is a static calculator. To refresh the examples, edit the configuration and verify each link, calculation and text manually before rebuilding. There is no refresh API. Build and check locally with Node 24 and Python 3.12.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Open [the local preview](http://localhost:8000/?scene=bike) and check the scenarios and print view. The shared navigation and visit counter are supplied by CoolCode on the live site. The smoke test serves the project under its own path and stubs the shared asset.

Publish verified source changes on main. GitHub Actions rebuilds and deploys to Pages. Keep generated dist and browser-checks out of Git. Follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for catalogue metadata, guide synchronization, the static operations record and live checks.

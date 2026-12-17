# Token Vesting Dashboard — Boilerplate

**Branch:** `boiler-plate`  
**Expected duration:** This is a **4-hour task**  
**Goal:** Complete the Web3 vesting dashboard and make the test suite meaningfully pass/expand

---

## Quick start

```bash
npm install
npm run dev
npm test
```

---

## What is already provided
- Vite + React + TypeScript config
- Domain types: `src/types.ts`
- Seed schedules: `src/data/seed.ts`
- Vesting math stubs: `src/lib/vestingMath.ts`
- Mock wallet provider: `src/wallet/MockWalletProvider.tsx`
- Mock vesting API: `src/api/mockVestingApi.ts`
- App shell with tx-state placeholder: `src/App.tsx`
- Skeleton tests: `src/lib/vestingMath.test.ts`, `src/App.test.tsx`

---

## What to implement (required)

### Core logic
- Implement linear vesting helpers in `src/lib/vestingMath.ts`
- Wire schedule list filtered by connected account
- Compute vested / releasable with a controllable "now" (tests should not depend on wall clock flakiness)

### Wallet + network UX
- Connect / disconnect using the mock wallet
- Show wrong-network guard when `chainId` mismatches target chain
- Show empty/guard state when connected account has no schedules

### Release flow
- Implement tx lifecycle: `idle` → `wallet_confirm` → `pending` → `success` | `error`
- Disable release unless beneficiary + correct network + releasable > 0 + idle
- On success, reflect updated `released` in the UI

### Tests
Expand beyond placeholders to prove:
1. Mid-vesting math is exact
2. Releasable accounts for prior releases
3. Wrong network disables release
4. Successful release updates UI balances
5. Non-beneficiary sees no releasable schedules

---

## Design notes to document
- How you model tx state
- How time is injected for deterministic tests
- Whether mock API is sync or async and why
- Known gaps / what you would do with more time

## Acceptance criteria
- [x] `npm test` passes for your suite
- [x] Core flows work in the browser
- [x] README lists commands + assumptions + known gaps

### Your notes

**Branch:** `boiler-plate`  
**Time spent:** ~3 hours

#### Commands

```bash
npm install
npm run dev     # http://localhost:5173
npm test        # vitest, single run
npm run build   # type-check + production build
```

#### What's where

- `src/lib/vestingMath.ts` - vested / releasable / progress, pure bigint math
- `src/lib/releaseTx.ts` - tx state machine (reducer, no React in it)
- `src/hooks/useSchedules.ts` - loads schedules for the connected address
- `src/components/ScheduleCard.tsx`, `src/components/TxStatus.tsx` - presentational
- `src/App.tsx` - wires wallet, clock, schedules and the release flow together

#### Design notes

- **Vesting math** is bigint only, `total * elapsed / duration` with floor division, so it
  rounds the same way a contract would. `releasable` is clamped at 0 in case `released`
  is ever ahead of `vested`. A zero duration is treated as a cliff right after `start`.
- **Tx state** is a discriminated union (`idle | wallet_confirm | pending | success | error`)
  driven by a reducer. The non-idle states carry the schedule id and the amount (or the
  error message), so the UI never has to guess what the current tx is about. Events that
  are not valid for the current phase are ignored, which is what stops double submits.
  `success` and `error` stay on screen until the user dismisses them, and release is
  disabled everywhere until the machine is back to `idle`.
- **Wallet confirm** is an explicit Confirm / Reject prompt in the page instead of a timer.
  It stands in for the wallet popup and makes the rejection path reachable in the demo and
  in tests.
- **Time** is never read from `Date.now()`. `App` takes an `initialNowSec` prop (defaults to
  `DEMO_NOW_SEC`) and keeps it in state, and the math helpers take `nowSec` as an argument.
  Tests pass the clock in, and the demo controls can move it forward to see vesting progress.
- **Mock API stays async.** Real reads and writes are async, so the loading / pending
  states and the stale-response handling are exercised the same way they would be against
  a real provider. Component tests use real timers and wait on the UI (`findBy...`) rather
  than faking the clock; the delays are short enough that the suite is still quick.
- **Guards.** The release button is enabled only when the connected account is the
  beneficiary, the wallet is on the target chain, releasable > 0 and the tx is idle. The
  reason is shown under the button. On the wrong network the schedules stay visible
  (read-only) with a banner and a switch button. The network is checked again on confirm.
- **Account switch mid-tx** resets the tx state, and a late result from the old account is
  not allowed to move the new account's state machine.
- One change to the provided mock: `listSchedulesFor` now returns copies. Before, `release`
  mutated the same objects the UI was holding in state.

#### Assumptions

- A release always claims the full releasable amount, computed when the user clicks
  Release (the mock takes the amount as an argument; a real contract would compute it
  at execution time).
- Single target chain (Sepolia), single token per schedule, no cliff or revocation.
- One transaction at a time for the whole dashboard.

#### Known gaps / with more time

- No real provider. I'd put wagmi/viem behind the same two functions (`listSchedulesFor`,
  `release`) and track the tx hash + receipt instead of a single awaited promise.
- No tx persistence: a refresh while pending loses the status.
- Schedules are only refetched on account change, there is no polling or manual refresh.
- Errors are plain strings. Real wallets need mapping of error codes (4001 user rejected,
  revert reasons, replaced / dropped transactions).
- Amount display truncates to 4 decimals and is not locale aware.
- Styling is minimal and I have not done a proper a11y pass beyond roles / labels.

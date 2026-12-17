import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import * as api from "./api/mockVestingApi";
import { DEMO_NOW_SEC } from "./data/seed";
import { MockWalletProvider } from "./wallet/MockWalletProvider";

function renderApp(nowSec = DEMO_NOW_SEC) {
  render(
    <MockWalletProvider>
      <App initialNowSec={nowSec} />
    </MockWalletProvider>,
  );
  return userEvent.setup();
}

// Connects as BENEFICIARY_A (the mock wallet default) and waits for the list.
async function connect(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /connect wallet/i }));
  return screen.findByRole("article", { name: "Schedule #1" });
}

function releaseButton(card: HTMLElement) {
  return within(card).getByRole("button", { name: "Release" });
}

describe("VestingDashboard", () => {
  beforeEach(() => {
    api.__resetMockSchedulesForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks to connect and shows no schedules while disconnected", () => {
    renderApp();
    expect(
      screen.getByRole("heading", { name: /token vesting dashboard/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/connect a wallet to see/i)).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("lists the connected beneficiary's schedules with vested / releasable", async () => {
    const user = renderApp();
    const first = await connect(user);
    const second = screen.getByRole("article", { name: "Schedule #2" });

    expect(screen.getAllByRole("article")).toHaveLength(2);

    expect(within(first).getByTestId("vested")).toHaveTextContent(/^500,000 DEMO$/);
    expect(within(first).getByTestId("released")).toHaveTextContent(/^0 DEMO$/);
    expect(within(first).getByTestId("releasable")).toHaveTextContent(/^500,000 DEMO$/);

    // fully vested, 100k released earlier
    expect(within(second).getByTestId("vested")).toHaveTextContent(/^500,000 DEMO$/);
    expect(within(second).getByTestId("released")).toHaveTextContent(/^100,000 DEMO$/);
    expect(within(second).getByTestId("releasable")).toHaveTextContent(/^400,000 DEMO$/);

    expect(releaseButton(first)).toBeEnabled();
    expect(releaseButton(second)).toBeEnabled();
  });

  it("recomputes amounts when the clock moves", async () => {
    const user = renderApp();
    const first = await connect(user);

    await user.click(screen.getByRole("button", { name: "Clock +250s" }));

    expect(within(first).getByTestId("vested")).toHaveTextContent(/^750,000 DEMO$/);
    expect(within(first).getByTestId("releasable")).toHaveTextContent(/^750,000 DEMO$/);
  });

  it("disables release on the wrong network until the user switches back", async () => {
    const user = renderApp();
    const first = await connect(user);

    await user.click(screen.getByRole("button", { name: /switch to wrong network/i }));

    const banner = screen.getByRole("alert");
    expect(banner).toHaveTextContent(/wrong network/i);
    for (const button of screen.getAllByRole("button", { name: "Release" })) {
      expect(button).toBeDisabled();
    }

    await user.click(within(banner).getByRole("button", { name: /switch to sepolia/i }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(releaseButton(first)).toBeEnabled();
  });

  it("runs the release lifecycle and updates balances on success", async () => {
    const user = renderApp();
    const first = await connect(user);
    const second = screen.getByRole("article", { name: "Schedule #2" });
    const status = screen.getByRole("status");

    expect(status).toHaveTextContent(/idle/i);

    await user.click(releaseButton(first));
    expect(status).toHaveTextContent(/waiting for wallet/i);
    expect(status).toHaveTextContent("release 500,000 DEMO from schedule #1");
    // nothing else can be started while a tx is in flight
    expect(releaseButton(first)).toBeDisabled();
    expect(releaseButton(second)).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(status).toHaveTextContent(/pending/i);
    expect(releaseButton(second)).toBeDisabled();

    expect(
      await screen.findByText(/released 500,000 DEMO from schedule #1/i, undefined, {
        timeout: 3000,
      }),
    ).toBeInTheDocument();
    expect(status).toHaveTextContent(/success/i);

    expect(within(first).getByTestId("released")).toHaveTextContent(/^500,000 DEMO$/);
    expect(within(first).getByTestId("releasable")).toHaveTextContent(/^0 DEMO$/);
    expect(releaseButton(first)).toBeDisabled();
    // the other schedule is untouched
    expect(within(second).getByTestId("released")).toHaveTextContent(/^100,000 DEMO$/);

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(status).toHaveTextContent(/idle/i);
    expect(releaseButton(first)).toBeDisabled();
    expect(releaseButton(second)).toBeEnabled();
  });

  it("shows an error and keeps balances when the wallet request is rejected", async () => {
    const user = renderApp();
    const first = await connect(user);
    const status = screen.getByRole("status");

    await user.click(releaseButton(first));
    await user.click(screen.getByRole("button", { name: "Reject" }));

    expect(status).toHaveTextContent(/failed/i);
    expect(status).toHaveTextContent(/rejected/i);
    expect(within(first).getByTestId("released")).toHaveTextContent(/^0 DEMO$/);
    expect(within(first).getByTestId("releasable")).toHaveTextContent(/^500,000 DEMO$/);

    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(status).toHaveTextContent(/idle/i);
    expect(releaseButton(first)).toBeEnabled();
  });

  it("shows the error and keeps balances when the release fails after confirm", async () => {
    vi.spyOn(api, "release").mockResolvedValueOnce({
      ok: false,
      error: "Execution reverted",
    });
    const user = renderApp();
    const first = await connect(user);
    const status = screen.getByRole("status");

    await user.click(releaseButton(first));
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(await screen.findByText(/release failed: execution reverted/i)).toBeInTheDocument();
    expect(status).toHaveTextContent(/failed/i);
    expect(within(first).getByTestId("released")).toHaveTextContent(/^0 DEMO$/);
    expect(within(first).getByTestId("releasable")).toHaveTextContent(/^500,000 DEMO$/);
    expect(releaseButton(first)).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(status).toHaveTextContent(/idle/i);
    expect(releaseButton(first)).toBeEnabled();
  });

  it("surfaces a thrown error from the release call", async () => {
    vi.spyOn(api, "release").mockRejectedValueOnce(new Error("RPC timeout"));
    const user = renderApp();
    const first = await connect(user);

    await user.click(releaseButton(first));
    await user.click(screen.getByRole("button", { name: "Confirm" }));

    expect(await screen.findByText(/release failed: rpc timeout/i)).toBeInTheDocument();
    expect(within(first).getByTestId("released")).toHaveTextContent(/^0 DEMO$/);
  });

  it("drops the tx state when the account changes while a release is pending", async () => {
    const releaseSpy = vi.spyOn(api, "release");
    const user = renderApp();
    const first = await connect(user);

    await user.click(releaseButton(first));
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(screen.getByRole("status")).toHaveTextContent(/pending/i);

    await user.click(screen.getByRole("button", { name: /use 0x2222/i }));
    expect(screen.getByRole("status")).toHaveTextContent(/idle/i);
    await screen.findByRole("article", { name: "Schedule #3" });

    // let the old account's release finish; it must not show up as this account's tx
    await act(async () => {
      await releaseSpy.mock.results[0].value;
    });
    expect(screen.getByRole("status")).toHaveTextContent(/idle/i);
    expect(screen.queryByText(/released 500,000 DEMO/i)).not.toBeInTheDocument();

    // the release itself still went through for the original account
    await user.click(screen.getByRole("button", { name: /use 0x1111/i }));
    const firstAgain = await screen.findByRole("article", { name: "Schedule #1" });
    expect(within(firstAgain).getByTestId("released")).toHaveTextContent(/^500,000 DEMO$/);
    expect(within(firstAgain).getByTestId("releasable")).toHaveTextContent(/^0 DEMO$/);
  });

  it("shows an empty state with nothing to release for a non-beneficiary", async () => {
    const user = renderApp();
    await connect(user);

    await user.click(screen.getByRole("button", { name: /use 0x9999/i }));

    expect(await screen.findByText(/no vesting schedules/i)).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Release" })).not.toBeInTheDocument();
  });

  it("keeps release disabled for a schedule that has not started", async () => {
    const user = renderApp();
    await connect(user);

    await user.click(screen.getByRole("button", { name: /use 0x2222/i }));

    const third = await screen.findByRole("article", { name: "Schedule #3" });
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(within(third).getByTestId("vested")).toHaveTextContent(/^0 DEMO$/);
    expect(within(third).getByTestId("releasable")).toHaveTextContent(/^0 DEMO$/);
    expect(releaseButton(third)).toBeDisabled();
  });

  it("clears the list on disconnect", async () => {
    const user = renderApp();
    await connect(user);

    await user.click(screen.getByRole("button", { name: /disconnect/i }));

    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /connect wallet/i })).toBeInTheDocument();
  });
});

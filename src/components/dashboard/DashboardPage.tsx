import { useState } from "react";
import type { MarketState } from "../../models/MarketState";
import type { User } from "../../models/User";
import { DashboardBorrowersTab } from "./DashboardBorrowersTab";
import { DashboardMarketTab } from "./DashboardMarketTab";
import { DashboardPositionTab } from "./DashboardPositionTab";

type DashboardPageProps = {
  user: User;
  marketState: MarketState;
  isSyncingSession: boolean;
};

type DashboardTab = "position" | "market" | "borrowers";

export function DashboardPage({
  user,
  marketState,
  isSyncingSession,
}: DashboardPageProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("position");
  const { pool, borrowerPositions } = marketState;

  return (
    <>
      <div
        className="nav nav-tabs mb-4"
        role="group"
        aria-label="Sections du tableau de bord"
      >
        <button
          className={`nav-link${activeTab === "position" ? " active" : ""}`}
          type="button"
          aria-pressed={activeTab === "position"}
          onClick={() => setActiveTab("position")}
        >
          Ma position
        </button>
        <button
          className={`nav-link${activeTab === "market" ? " active" : ""}`}
          type="button"
          aria-pressed={activeTab === "market"}
          onClick={() => setActiveTab("market")}
        >
          Marché
        </button>
        <button
          className={`nav-link${activeTab === "borrowers" ? " active" : ""}`}
          type="button"
          aria-pressed={activeTab === "borrowers"}
          onClick={() => setActiveTab("borrowers")}
        >
          Positions d'emprunt actives
        </button>
      </div>

      {activeTab === "position" && <DashboardPositionTab user={user} />}
      {activeTab === "market" && (
        <DashboardMarketTab
          poolState={pool}
          isSyncingSession={isSyncingSession}
        />
      )}
      {activeTab === "borrowers" && (
        <DashboardBorrowersTab borrowerPositions={borrowerPositions} />
      )}
    </>
  );
}

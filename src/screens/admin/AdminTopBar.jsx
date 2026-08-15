import React, { useEffect, useRef, useState } from "react";
import { Avatar, Button, TopBar } from "../../ui";
import "./AdminTopBar.css";

/**
 * AdminTopBar
 *
 * Presentational admin navigation bar.
 *
 * The sync indicator is driven by `lastSyncAt`, which is supplied by
 * AdminPortal.jsx from the Firestore snapshot listeners.
 *
 * It shows:
 *   ● Live
 *   Last updated 7:53:21 PM · 4s ago
 *
 * This makes it immediately clear to an admin when the dashboard last
 * received fresh backend data.
 */
export default function AdminTopBar({
  lastSyncAt,
  onExport,
  exportBusy = false,
  filtersActive = false,
  totalCount = 0,
  filteredCount = 0,
  onManageDesk,
  onImportSlots,
  onForceLogout,
  onDangerReset,
  onDangerDelete,
  onSignOut,
  userEmail,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dangerOpen, setDangerOpen] = useState(false);

  const menuRef = useRef(null);

  // Export scope popover.
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef(null);

  /*
   * Re-render once every second so the relative "ago" value stays current.
   * The actual timestamp itself always comes from Firestore snapshot receipt.
   */
  const [, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTick((tick) => tick + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  /*
   * Close overflow menu when clicking outside or pressing Escape.
   */
  useEffect(() => {
    if (!menuOpen) {
      setDangerOpen(false);
      return undefined;
    }

    const handleMouseDown = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  /*
   * Close export scope popover when clicking outside or pressing Escape.
   */
  useEffect(() => {
    if (!exportOpen) return undefined;

    const handleMouseDown = (event) => {
      if (
        exportRef.current &&
        !exportRef.current.contains(event.target)
      ) {
        setExportOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setExportOpen(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [exportOpen]);

  /*
   * Close the overflow menu before running an action.
   */
  const pick = (fn) => () => {
    setMenuOpen(false);

    if (fn) {
      fn();
    }
  };

  /*
   * Export behaviour:
   *
   * No active filters:
   *   Export all candidates immediately.
   *
   * Active filters:
   *   Open the scope menu so the admin can choose filtered/all.
   */
  const handleExportClick = () => {
    if (exportBusy) return;

    if (filtersActive) {
      setExportOpen((open) => !open);
    } else {
      onExport("all");
    }
  };

  const pickScope = (scope) => () => {
    setExportOpen(false);
    onExport(scope);
  };

  /*
   * Format the "ago" portion of the sync indicator.
   */
  const getRelativeSyncTime = () => {
    if (!lastSyncAt) {
      return "Waiting for data…";
    }

    const elapsedSeconds = Math.max(
      0,
      Math.floor((Date.now() - lastSyncAt.getTime()) / 1000)
    );

    if (elapsedSeconds < 60) {
      return `${elapsedSeconds}s ago`;
    }

    const elapsedMinutes = Math.floor(elapsedSeconds / 60);

    if (elapsedMinutes < 60) {
      return `${elapsedMinutes}m ago`;
    }

    const elapsedHours = Math.floor(elapsedMinutes / 60);

    return `${elapsedHours}h ago`;
  };

  /*
   * Format the exact time at which the dashboard received the latest
   * Firestore snapshot.
   */
  const getAbsoluteSyncTime = () => {
    if (!lastSyncAt) {
      return null;
    }

    return lastSyncAt.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const isWaiting = !lastSyncAt;

  const relativeSyncTime = getRelativeSyncTime();
  const absoluteSyncTime = getAbsoluteSyncTime();

  return (
    <TopBar
      variant="admin"
      left={
        <>
          <img
            className="admin-topbar__lockup"
            src="/brand/wordmark-white.png"
            alt="MAFIA"
          />

          <span className="admin-topbar__microlabel">
            Admin
          </span>
        </>
      }
      right={
        <>
          {/* Live data status */}
          <span
            className={
              "admin-sync" +
              (isWaiting ? " admin-sync--waiting" : "")
            }
            role="status"
            aria-live="polite"
            title={
              absoluteSyncTime
                ? `Latest Firestore update received at ${absoluteSyncTime}`
                : "Waiting for the first Firestore update"
            }
          >
            <span
              className="admin-sync__dot"
              aria-hidden="true"
            />

            <span className="admin-sync__status">
              {isWaiting ? "Waiting" : "Live"}
            </span>

            {!isWaiting && (
              <>
                <span
                  className="admin-sync__separator"
                  aria-hidden="true"
                >
                  ·
                </span>

                <span className="admin-sync__label">
                  Last updated {absoluteSyncTime}
                </span>

                <span
                  className="admin-sync__relative"
                  aria-label={`Updated ${relativeSyncTime}`}
                >
                  · {relativeSyncTime}
                </span>
              </>
            )}

            {isWaiting && (
              <span className="admin-sync__label">
                for data…
              </span>
            )}
          </span>

          {/* Export */}
          <span
            className="admin-topbar__menuwrap"
            ref={exportRef}
          >
            <Button
              size="sm"
              variant="secondary"
              loading={exportBusy}
              onClick={handleExportClick}
              aria-haspopup={filtersActive ? "menu" : undefined}
              aria-expanded={
                filtersActive ? exportOpen : undefined
              }
            >
              Export
            </Button>

            {exportOpen ? (
              <div
                className="admin-menu admin-export-menu"
                role="menu"
                aria-label="Export scope"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="admin-menu__item"
                  onClick={pickScope("filtered")}
                >
                  Export{" "}
                  <span className="admin-menu__count">
                    {filteredCount}
                  </span>{" "}
                  filtered
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="admin-menu__item"
                  onClick={pickScope("all")}
                >
                  Export all{" "}
                  <span className="admin-menu__count">
                    {totalCount}
                  </span>
                </button>
              </div>
            ) : null}
          </span>

          {/* More actions */}
          <span
            className="admin-topbar__menuwrap"
            ref={menuRef}
          >
            <button
              type="button"
              className="admin-topbar__more"
              aria-label="More actions"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() =>
                setMenuOpen((open) => !open)
              }
            >
              ⋯
            </button>

            {menuOpen ? (
              <div
                className="admin-menu"
                role="menu"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="admin-menu__item"
                  onClick={pick(onManageDesk)}
                >
                  Check-in desk…
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="admin-menu__item"
                  onClick={pick(onImportSlots)}
                >
                  Import time slots…
                </button>

                <div
                  className="admin-menu__divider"
                  aria-hidden="true"
                />

                <button
                  type="button"
                  role="menuitem"
                  className="admin-menu__item admin-menu__item--destructive"
                  onClick={pick(onForceLogout)}
                >
                  Force logout all…
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="admin-menu__item admin-menu__item--destructive"
                  aria-expanded={dangerOpen}
                  onClick={() =>
                    setDangerOpen((open) => !open)
                  }
                >
                  Danger zone…
                </button>

                {dangerOpen ? (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      className="admin-menu__item admin-menu__item--warn admin-menu__item--sub"
                      onClick={pick(onDangerReset)}
                    >
                      Reset interview data…
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      className="admin-menu__item admin-menu__item--destructive admin-menu__item--sub"
                      onClick={pick(onDangerDelete)}
                    >
                      Delete ALL candidate data…
                    </button>
                  </>
                ) : null}

                <div
                  className="admin-menu__divider"
                  aria-hidden="true"
                />

                <button
                  type="button"
                  role="menuitem"
                  className="admin-menu__item"
                  onClick={pick(onSignOut)}
                >
                  Sign out
                </button>
              </div>
            ) : null}
          </span>

          {/* Admin account */}
          <span className="admin-topbar__user">
            <Avatar
              name={userEmail}
              size={32}
            />

            <span className="admin-topbar__email">
              {userEmail}
            </span>
          </span>
        </>
      }
    />
  );
}

"use client";

import { useMemo } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  CircleAlert,
  CircleDollarSign,
  CircleX,
  Flame,
  PackageCheck,
  WalletCards,
} from "lucide-react";
import { getJakartaDateKey, getOwnerDashboardSummary } from "@/lib/owner-dashboard";
import "./owner-dashboard.css";

function formatRupiah(value) {
  return `Rp${Number(value || 0).toLocaleString("id-ID")}`;
}

function compactNumber(value) {
  return new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatClosingDate(value, today) {
  if (!value) return "Tanggal tidak tersedia";
  const dateKey = String(value).slice(0, 10);
  if (dateKey === today) return "Hari ini";
  const yesterday = new Date(`${today}T00:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  if (dateKey === yesterday.toISOString().slice(0, 10)) return "Kemarin";
  return new Date(`${dateKey}T12:00:00+07:00`).toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatClosingTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function weekdayLabel(value) {
  return new Date(`${value}T12:00:00.000Z`).toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
  });
}

export default function OwnerDashboardPanel({
  orders,
  menus,
  operations,
  onSelectTab,
  onOpenMenu,
  onOpenReport,
}) {
  const today = getJakartaDateKey();
  const summary = useMemo(
    () => getOwnerDashboardSummary({ orders, menus, operations, today }),
    [orders, menus, operations, today],
  );
  const todayChange = summary.yesterdaySales > 0
    ? ((summary.todaySales - summary.yesterdaySales) / summary.yesterdaySales) * 100
    : null;
  const paymentTotal = summary.paymentTotals.total;
  const qrisShare = paymentTotal ? (summary.paymentTotals.qris / paymentTotal) * 100 : 0;
  const cashShare = paymentTotal ? (summary.paymentTotals.cash / paymentTotal) * 100 : 0;
  const otherShare = paymentTotal ? (summary.paymentTotals.other / paymentTotal) * 100 : 0;
  const maxDailySales = Math.max(...summary.weeklyTrend.map((day) => day.total), 1);
  const bestSeller = summary.topMenus[0];
  const firstLowStock = summary.lowStockItems[0];
  const firstUnavailableMenu = summary.unavailableMenus[0];
  const latestActivity = summary.latestActivity;
  const latestClosing = summary.latestClosing;

  return (
    <div className="owner-dashboard">
      <section className="owner-kpi-grid" aria-label="Ringkasan usaha">
        <article className="owner-kpi-card">
          <div className="owner-kpi-icon owner-kpi-icon--green"><CircleDollarSign size={19} /></div>
          <div className="owner-kpi-copy">
            <span className="owner-kpi-label">Omzet Hari Ini</span>
            <strong className="owner-kpi-value">{formatRupiah(summary.todaySales)}</strong>
            <small className={todayChange === null || todayChange >= 0 ? "owner-kpi-change is-positive" : "owner-kpi-change is-negative"}>
              {todayChange === null
                ? "Belum ada transaksi kemarin"
                : <>{todayChange >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(todayChange).toFixed(1)}% dibanding kemarin</>}
            </small>
          </div>
        </article>

        <article className="owner-kpi-card owner-kpi-card--highlight">
          <div className="owner-kpi-icon owner-kpi-icon--red"><ArrowUpRight size={19} /></div>
          <div className="owner-kpi-copy">
            <span className="owner-kpi-label">Laba Bersih Bulan Ini</span>
            <strong className="owner-kpi-value">{formatRupiah(summary.monthlyNet)}</strong>
            <small className={summary.monthlyNet >= 0 ? "owner-kpi-change is-positive" : "owner-kpi-change is-negative"}>
              Margin bersih {summary.margin.toFixed(1)}%
            </small>
          </div>
        </article>

        <article className="owner-kpi-card">
          <div className="owner-kpi-icon owner-kpi-icon--amber"><WalletCards size={19} /></div>
          <div className="owner-kpi-copy">
            <span className="owner-kpi-label">Total Pengeluaran</span>
            <strong className="owner-kpi-value">{formatRupiah(summary.monthlyExpenses)}</strong>
            <small className="owner-kpi-note">Bulan berjalan · operasional &amp; bahan</small>
          </div>
        </article>

        <article className="owner-kpi-card">
          <div className="owner-kpi-icon owner-kpi-icon--orange"><Flame size={19} /></div>
          <div className="owner-kpi-copy">
            <span className="owner-kpi-label">Menu Terlaris Hari Ini</span>
            <strong className="owner-kpi-value owner-kpi-value--menu" title={bestSeller?.name || ""}>
              {bestSeller?.sold ? bestSeller.name : "Belum ada penjualan"}
            </strong>
            <small className="owner-kpi-note">
              {bestSeller?.sold ? `${bestSeller.sold} terjual hari ini` : "Menunggu transaksi lunas"}
            </small>
          </div>
        </article>
      </section>

      <div className="owner-dashboard-row">
        <section className="owner-card owner-trend-card">
          <header className="owner-card-header">
            <div>
              <h2>Tren Omzet 7 Hari Terakhir</h2>
              <p>Transaksi lunas dari QRIS dan tunai.</p>
            </div>
            <button type="button" className="owner-link-button" onClick={() => onOpenReport(summary.weeklyTrend[0].date, today)}>
              Lihat Laporan Lengkap <ArrowUpRight size={14} />
            </button>
          </header>
          <div className="owner-trend-chart" role="img" aria-label="Grafik omzet tujuh hari terakhir, cokelat untuk QRIS dan krem untuk tunai">
            {summary.weeklyTrend.map((day) => {
              const height = day.total ? Math.max((day.total / maxDailySales) * 100, 4) : 0;
              return (
                <div className={`owner-chart-column${day.date === today ? " is-today" : ""}`} key={day.date}>
                  <span className="owner-chart-amount">{day.total ? compactNumber(day.total) : "—"}</span>
                  <div className="owner-chart-area">
                    <div className="owner-chart-bar" style={{ height: `${height}%` }}>
                      {day.total > 0 && (
                        <>
                          <span className="owner-chart-qris" style={{ height: `${(day.qris / day.total) * 100}%` }} />
                          <span className="owner-chart-cash" style={{ height: `${(day.cash / day.total) * 100}%` }} />
                          {day.other > 0 && <span className="owner-chart-other" style={{ height: `${(day.other / day.total) * 100}%` }} />}
                        </>
                      )}
                    </div>
                  </div>
                  <small>{weekdayLabel(day.date)}</small>
                </div>
              );
            })}
          </div>
        </section>

        <section className="owner-card owner-payment-card">
          <header className="owner-card-header">
            <div>
              <h2>Komposisi Pembayaran</h2>
              <p>Perbandingan transaksi lunas hari ini.</p>
            </div>
            <button type="button" className="owner-icon-link" aria-label="Buka pembayaran" onClick={() => onSelectTab("Pembayaran")}>
              <ArrowUpRight size={16} />
            </button>
          </header>
          <div className="owner-payment-breakdown" aria-label={`Total omzet lunas ${formatRupiah(paymentTotal)}`}>
            <div>
              <div className="owner-payment-row-heading">
                <span><i className="owner-legend-dot is-qris" />QRIS (DOKU)</span>
                <strong>{Math.round(qrisShare)}% <small>{formatRupiah(summary.paymentTotals.qris)}</small></strong>
              </div>
              <div className="owner-payment-row-track" role="img" aria-label={`QRIS ${Math.round(qrisShare)} persen`}>
                <span className="is-qris" style={{ width: `${qrisShare}%` }} />
              </div>
            </div>
            <div>
              <div className="owner-payment-row-heading">
                <span><i className="owner-legend-dot is-cash" />Tunai (Kasir)</span>
                <strong>{Math.round(cashShare)}% <small>{formatRupiah(summary.paymentTotals.cash)}</small></strong>
              </div>
              <div className="owner-payment-row-track" role="img" aria-label={`Tunai ${Math.round(cashShare)} persen`}>
                <span className="is-cash" style={{ width: `${cashShare}%` }} />
              </div>
            </div>
            {summary.paymentTotals.other > 0 && (
              <div>
                <div className="owner-payment-row-heading">
                  <span><i className="owner-legend-dot is-other" />Lainnya</span>
                  <strong>{Math.round(otherShare)}% <small>{formatRupiah(summary.paymentTotals.other)}</small></strong>
                </div>
                <div className="owner-payment-row-track" role="img" aria-label={`Pembayaran lainnya ${Math.round(otherShare)} persen`}>
                  <span className="is-other" style={{ width: `${otherShare}%` }} />
                </div>
              </div>
            )}
          </div>
          <div className={`owner-closing-summary${latestClosing ? "" : " is-empty"}`}>
            <div className="owner-closing-icon"><BadgeCheck size={17} /></div>
            <div className="owner-closing-copy">
              <strong>{latestClosing ? "Closing terakhir tercatat" : "Belum ada closing tercatat"}</strong>
              <span>
                {latestClosing
                  ? `${formatClosingDate(latestClosing.date, today)}${formatClosingTime(latestClosing.createdAt) ? ` ${formatClosingTime(latestClosing.createdAt)} WIB` : ""}`
                  : "Buat closing untuk mencatat rekap harian."}
              </span>
            </div>
            <div className="owner-closing-net">
              <small>Bersih</small>
              <strong>{latestClosing ? formatRupiah(latestClosing.net) : "—"}</strong>
            </div>
            <button type="button" aria-label="Buka closing harian" onClick={() => onSelectTab("Closing Harian")}>
              <ArrowUpRight size={15} />
            </button>
          </div>
        </section>
      </div>

      <div className="owner-dashboard-row owner-dashboard-row--lower">
        <section className="owner-card owner-menu-card">
          <header className="owner-card-header">
            <div>
              <h2>Performa Menu Teratas</h2>
              <p>Kontribusi omzet menu dari transaksi lunas hari ini.</p>
            </div>
            <button type="button" className="owner-link-button" onClick={() => onSelectTab("Kelola Menu")}>
              Kelola Menu <ArrowUpRight size={14} />
            </button>
          </header>
          <div className="owner-menu-table-wrap">
            <table className="owner-menu-table">
              <thead><tr><th>Menu</th><th>Terjual</th><th>Omzet</th><th>Status Menu</th></tr></thead>
              <tbody>
                {summary.topMenus.length ? summary.topMenus.map((menu) => (
                  <tr key={menu.id}>
                    <td><button type="button" className="owner-menu-name" onClick={() => onOpenMenu(menu)}>{menu.name}</button></td>
                    <td>{menu.sold.toLocaleString("id-ID")}</td>
                    <td>{formatRupiah(menu.revenue)}</td>
                    <td><span className={`owner-status-pill${menu.available ? " is-available" : " is-unavailable"}`}>{menu.available ? "Tersedia" : "Habis"}</span></td>
                  </tr>
                )) : <tr><td colSpan={4} className="owner-table-empty">Belum ada menu untuk ditampilkan.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <section className="owner-card owner-attention-card">
          <header className="owner-card-header">
            <div>
              <h2>Perhatian Owner</h2>
              <p>Hal yang perlu dipantau hari ini.</p>
            </div>
          </header>
          <div className="owner-alert-list">
            <button type="button" className={`owner-alert-item${firstLowStock ? " is-warning" : " is-safe"}`} onClick={() => onSelectTab("Persediaan")}>
              <span className="owner-alert-icon">{firstLowStock ? <CircleAlert size={16} /> : <PackageCheck size={16} />}</span>
              <span className="owner-alert-copy">
                <strong>{firstLowStock ? `${firstLowStock.name} menipis` : "Persediaan bahan"}</strong>
                <small>
                  {firstLowStock
                    ? `${firstLowStock.quantity} ${firstLowStock.unit} tersisa · minimum ${firstLowStock.minimum} ${firstLowStock.unit}${summary.lowStockItems.length > 1 ? ` · ${summary.lowStockItems.length - 1} bahan lain` : ""}`
                    : operations.inventory?.length ? "Semua bahan di atas batas minimum." : "Belum ada bahan terdaftar."}
                </small>
              </span>
              <ArrowUpRight size={15} />
            </button>

            <button type="button" className={`owner-alert-item${firstUnavailableMenu ? " is-danger" : " is-safe"}`} onClick={() => onSelectTab("Kelola Menu")}>
              <span className="owner-alert-icon">{firstUnavailableMenu ? <CircleX size={16} /> : <BadgeCheck size={16} />}</span>
              <span className="owner-alert-copy">
                <strong>{firstUnavailableMenu ? `${firstUnavailableMenu.name} tidak tersedia` : "Ketersediaan menu"}</strong>
                <small>
                  {firstUnavailableMenu
                    ? `${summary.unavailableMenus.length} menu sedang tidak tersedia.`
                    : menus.length ? "Semua menu aktif tersedia untuk dipesan." : "Belum ada menu terdaftar."}
                </small>
              </span>
              <ArrowUpRight size={15} />
            </button>

            <button type="button" className={`owner-alert-item${latestActivity ? " is-neutral" : " is-safe"}`} onClick={() => onSelectTab("Audit Log")}>
              <span className="owner-alert-icon"><Activity size={16} /></span>
              <span className="owner-alert-copy">
                <strong>{latestActivity ? `Aktivitas: ${latestActivity.action}` : "Aktivitas hari ini"}</strong>
                <small>{latestActivity ? latestActivity.detail : "Belum ada aktivitas tercatat hari ini."}</small>
              </span>
              <ArrowUpRight size={15} />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

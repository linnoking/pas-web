import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { BerandaData, BerandaPreorder } from "./beranda-data";
import RevenueChart from "./RevenueChart";

const REASON_ICONS: IconName[] = ["cloud-rain", "bag", "store"];

const STATUS_TONE: Record<BerandaPreorder["status"], string> = {
  DP: "is-dp",
  Menunggu: "is-waiting",
  Lunas: "is-paid",
};

function paymentTone(payment: string) {
  if (payment === "QRIS") return "is-qris";
  if (payment === "Transfer") return "is-transfer";
  return "is-cash";
}

export default function BerandaDashboard({ data }: { data: BerandaData }) {
  const { recommendation, weather, kpis, impact, stock } = data;
  const delta = recommendation.usualQty - recommendation.qty;
  const deltaText =
    delta === 0
      ? "sesuai biasanya"
      : `${Math.abs(delta)} porsi ${
          delta > 0 ? "lebih sedikit" : "lebih banyak"
        } dari biasanya`;
  const rangeSpan = recommendation.rangeMax - recommendation.rangeMin;
  const rangePosition =
    rangeSpan === 0
      ? 50
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((recommendation.qty - recommendation.rangeMin) / rangeSpan) * 100,
            ),
          ),
        );

  return (
    <div className="beranda">
      <header className="beranda-head">
        <div className="beranda-head-intro">
          <span className="beranda-mascot" aria-hidden="true">
            <Image
              src="/images/pas-logo.jpg"
              alt=""
              width={56}
              height={56}
              className="beranda-mascot-img"
            />
          </span>
          <div>
            <p className="beranda-eyebrow">
              <Icon name="calendar" size={16} />
              <span>{data.dateLabel}</span>
              <span className="beranda-demo">Data demo</span>
            </p>
            <h1 className="beranda-title">Halo, Bu Sari</h1>
            <p className="beranda-sub">
              Rencana produksi besok dan ringkasan warung hari ini.
            </p>
          </div>
        </div>
        <div className="beranda-head-actions">
          <Link href="/order" className="pas-btn pas-btn--primary">
            <Icon name="plus" size={16} />
            Tambah order
          </Link>
          <Link href="/nota" className="pas-btn pas-btn--ghost">
            <Icon name="receipt" size={16} />
            Upload nota
          </Link>
        </div>
      </header>

      <div className="beranda-grid">
        <article
          className="beranda-card beranda-reco"
          aria-labelledby="beranda-reco-title"
        >
          <div className="beranda-reco-grid">
            <div className="beranda-reco-main">
              <div className="beranda-card-head">
                <div>
                  <p className="beranda-kicker">Rekomendasi produksi besok</p>
                  <h2 className="beranda-reco-title" id="beranda-reco-title">
                    {recommendation.menu}
                  </h2>
                </div>
                <span className="beranda-status">
                  <span className="beranda-status-dot" aria-hidden="true" />
                  {recommendation.status}
                </span>
              </div>

              <div className="beranda-qty-row">
                <span className="beranda-qty">{recommendation.qty}</span>
                <span className="beranda-qty-unit">porsi</span>
                <span className="beranda-delta">
                  <Icon
                    name={delta > 0 ? "arrow-down-right" : "arrow-up-right"}
                    size={16}
                  />
                  {deltaText}
                </span>
              </div>

              <div className="beranda-range">
                <div
                  className="beranda-range-track"
                  aria-hidden="true"
                  style={{ "--range-pos": `${rangePosition}%` } as CSSProperties}
                >
                  <span />
                </div>
                <div className="beranda-range-labels">
                  <span>{recommendation.rangeMin} porsi</span>
                  <span>Rentang aman</span>
                  <span>{recommendation.rangeMax} porsi</span>
                </div>
              </div>

              <ul className="beranda-reasons">
                {recommendation.reasons.map((reason, index) => (
                  <li key={reason}>
                    <Icon
                      name={REASON_ICONS[index] ?? "check"}
                      size={16}
                    />
                    {reason}
                  </li>
                ))}
              </ul>

              <div className="beranda-reco-actions">
                <Link href="/prediksi" className="pas-btn pas-btn--primary">
                  Ubah angka
                  <Icon name="arrow-right" size={16} />
                </Link>
              </div>
            </div>

            <aside className="beranda-reco-side" aria-label="Rencana per menu">
              <p className="beranda-kicker">Rencana per menu</p>
              <ul className="beranda-plan">
                {data.plan.map((item) => (
                  <li key={item.menu}>
                    <span>{item.menu}</span>
                    <strong>{item.qty}</strong>
                  </li>
                ))}
              </ul>
              <div className="beranda-plan-total">
                <span>Total</span>
                <strong>{data.planTotal} porsi</strong>
              </div>
              <p className="beranda-side-note">
                Sisa hari ini dan cuaca sudah ikut dihitung.
              </p>
            </aside>
          </div>

          <div className="beranda-impact">
            <p className="beranda-impact-label">Dampak PAS minggu ini</p>
            <div className="beranda-impact-grid">
              <div>
                <strong>{impact.leftover}</strong>
                <span>porsi tidak terbuang</span>
              </div>
              <div>
                <strong>Rp{impact.savedK}K</strong>
                <span>hemat</span>
              </div>
              <div>
                <strong>{impact.followed}%</strong>
                <span>saran diikuti</span>
              </div>
            </div>
          </div>
        </article>

        <article
          className="beranda-card beranda-weather"
          aria-labelledby="beranda-weather-title"
        >
          <div className="beranda-card-head">
            <div>
              <p className="beranda-kicker">Cuaca besok</p>
              <h2 className="beranda-weather-title" id="beranda-weather-title">
                {weather.condition}
              </h2>
            </div>
            <span className="beranda-weather-icon">
              <Icon name="cloud-rain" size={32} />
            </span>
          </div>

          <p className="beranda-temperature">{weather.temperature}</p>
          <p className="beranda-location">
            <Icon name="pin" size={16} />
            {weather.location}
          </p>
          <p className="beranda-weather-day">{weather.dayLabel}</p>

          <div className="beranda-weather-stats">
            <div>
              <span>Peluang hujan</span>
              <strong>{weather.rainChance}%</strong>
            </div>
            <div>
              <span>Dampak order</span>
              <strong>{weather.note}</strong>
            </div>
          </div>

          <div className="beranda-rain-meter" aria-hidden="true">
            <span style={{ width: `${weather.rainChance}%` }} />
          </div>
          <p className="beranda-weather-note">
            Hujan sore biasanya menaikkan order online. Siapkan kemasan
            tambahan.
          </p>
        </article>

        <section className="beranda-kpis" aria-label="Ringkasan hari ini">
          <article className="beranda-kpi">
            <div className="beranda-kpi-top">
              <span className="beranda-kpi-icon is-chart">
                <Icon name="chart" size={20} />
              </span>
              <span className="beranda-kpi-label">Omzet hari ini</span>
            </div>
            <p className="beranda-kpi-value">Rp{kpis.revenueK}K</p>
            <p className="beranda-kpi-meta">
              <span className="beranda-up">
                <Icon name="arrow-up-right" size={16} />
                {kpis.revenueChange}%
              </span>{" "}
              dari kemarin
            </p>
          </article>

          <article className="beranda-kpi">
            <div className="beranda-kpi-top">
              <span className="beranda-kpi-icon is-bag">
                <Icon name="bag" size={20} />
              </span>
              <span className="beranda-kpi-label">Order hari ini</span>
            </div>
            <p className="beranda-kpi-value">
              {kpis.orders} <span className="beranda-kpi-unit">order</span>
            </p>
            <p className="beranda-kpi-meta">
              {kpis.dineIn} dine-in · {kpis.online} online
            </p>
          </article>

          <article className="beranda-kpi">
            <div className="beranda-kpi-top">
              <span className="beranda-kpi-icon is-trophy">
                <Icon name="trophy" size={20} />
              </span>
              <span className="beranda-kpi-label">Produk terlaris</span>
            </div>
            <p className="beranda-kpi-value is-text">{kpis.bestSeller.menu}</p>
            <p className="beranda-kpi-meta">
              {kpis.bestSeller.qty} porsi · {kpis.bestSeller.share}% dari total
            </p>
          </article>

          <article className="beranda-kpi">
            <div className="beranda-kpi-top">
              <span className="beranda-kpi-icon is-alert">
                <Icon name="alert" size={20} />
              </span>
              <span className="beranda-kpi-label">Sisa stok</span>
            </div>
            <p className="beranda-kpi-value">
              {kpis.leftover.qty}{" "}
              <span className="beranda-kpi-unit">porsi</span>
            </p>
            <p className="beranda-kpi-meta is-warning">
              {kpis.leftover.percent}% sisa · siapkan besok
            </p>
          </article>
        </section>

        <article
          className="beranda-card beranda-chart-card"
          aria-labelledby="beranda-chart-title"
        >
          <div className="beranda-card-head">
            <div>
              <p className="beranda-kicker">7 hari terakhir</p>
              <h2 className="beranda-card-title" id="beranda-chart-title">
                Omzet harian
              </h2>
            </div>
          </div>
          <RevenueChart days={data.revenue} change={kpis.revenueChange} />
        </article>

        <article
          className="beranda-card beranda-stock"
          aria-labelledby="beranda-stock-title"
        >
          <div className="beranda-card-head">
            <div>
              <p className="beranda-kicker">Hari ini</p>
              <h2 className="beranda-card-title" id="beranda-stock-title">
                Status stok
              </h2>
            </div>
            <span className="beranda-badge is-warning">Menipis</span>
          </div>

          <p className="beranda-stock-sub">
            Ayam Geprek · stok awal {stock.initial} porsi
          </p>

          <div className="beranda-stock-numbers">
            <div>
              <span>Awal</span>
              <strong>{stock.initial}</strong>
            </div>
            <div>
              <span>Terjual</span>
              <strong>{stock.sold}</strong>
            </div>
            <div className="is-danger">
              <span>Sisa</span>
              <strong>{stock.leftover}</strong>
              <em>{stock.percent}%</em>
            </div>
          </div>

          <div
            className="beranda-stock-track"
            role="img"
            aria-label={`Stok awal ${stock.initial} porsi, terjual ${stock.sold}, sisa ${stock.leftover} porsi (${stock.percent}%)`}
          >
            <span
              className="beranda-stock-sold"
              style={{ width: `${100 - stock.percent}%` }}
            />
            <span
              className="beranda-stock-left"
              style={{ width: `${stock.percent}%` }}
            />
          </div>

          <div className="beranda-stock-legend" aria-hidden="true">
            <span>
              <i className="is-sold" />
              Terjual
            </span>
            <span>
              <i className="is-left" />
              Sisa
            </span>
          </div>

          <p className="beranda-stock-note">
            <Icon name="alert" size={16} />
            Sisa di bawah 20%. Siapkan bahan untuk besok.
          </p>

          <Link href="/stok" className="pas-btn pas-btn--ghost pas-btn--small">
            Cek stok
            <Icon name="arrow-right" size={16} />
          </Link>
        </article>

        <article
          className="beranda-card beranda-preorders"
          aria-labelledby="beranda-preorders-title"
        >
          <div className="beranda-card-head">
            <div>
              <p className="beranda-kicker">Untuk besok</p>
              <h2 className="beranda-card-title" id="beranda-preorders-title">
                Pre-order
              </h2>
            </div>
            <Link
              href="/order"
              className="beranda-add"
              aria-label="Tambah pre-order"
            >
              <Icon name="plus" size={16} />
            </Link>
          </div>

          <ul className="beranda-preorder-list">
            {data.preorders.map((preorder) => (
              <li key={preorder.id} className="beranda-preorder">
                <div className="beranda-preorder-main">
                  <strong>{preorder.name}</strong>
                  <span>{preorder.note}</span>
                </div>
                <div className="beranda-preorder-meta">
                  <span>{preorder.qty} porsi</span>
                  <span>
                    <Icon name="clock" size={16} />
                    {preorder.time}
                  </span>
                </div>
                <span
                  className={cn("beranda-badge", STATUS_TONE[preorder.status])}
                >
                  {preorder.status}
                </span>
              </li>
            ))}
          </ul>

          <Link href="/order" className="beranda-text-link">
            Lihat semua {data.preorderTotal} pre-order
            <Icon name="arrow-right" size={16} />
          </Link>
        </article>

        <section
          className="beranda-card beranda-orders"
          aria-labelledby="beranda-orders-title"
        >
          <div className="beranda-card-head">
            <div>
              <p className="beranda-kicker">Hari ini</p>
              <h2 className="beranda-card-title" id="beranda-orders-title">
                Order terbaru
              </h2>
            </div>
            <Link href="/order" className="beranda-text-link">
              Lihat semua
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>

          <div className="beranda-table-wrap">
            <table className="beranda-table">
              <caption className="pas-visually-hidden">
                Lima order terbaru hari ini
              </caption>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Menu</th>
                  <th scope="col" className="is-sm">
                    Pelanggan
                  </th>
                  <th scope="col" className="is-md">
                    Tipe
                  </th>
                  <th scope="col" className="is-md">
                    Bayar
                  </th>
                  <th scope="col" className="is-right">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.code}>
                    <td>
                      <span className="beranda-order-code">{order.code}</span>
                      <span className="beranda-order-time">{order.time}</span>
                    </td>
                    <td className="beranda-order-menu">{order.menu}</td>
                    <td className="is-sm">{order.customer}</td>
                    <td className="is-md">{order.type}</td>
                    <td className="is-md">
                      <span
                        className={cn(
                          "beranda-pay",
                          paymentTone(order.payment),
                        )}
                      >
                        {order.payment}
                      </span>
                    </td>
                    <td className="is-right beranda-order-total">
                      Rp{order.totalK}K
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

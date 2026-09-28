import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CategorySection } from "../components/admin/settings/category-section";
import { PaymentSection } from "../components/admin/settings/payment-section";
import { Section } from "../components/admin/settings/shared";
import { SettingsSection } from "../components/admin/settings/store-section";
import { VoucherSection } from "../components/admin/settings/voucher-section";
import { ZoneSection } from "../components/admin/settings/zone-section";
import { useAdminSettings } from "../lib/api/hooks";
import { useIsAdmin } from "../lib/auth/guard";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
});

function AdminSettings() {
  const isAdmin = useIsAdmin();
  const [openId, setOpenId] = useState<string | null>("kategori");
  const { data: storeFlags } = useAdminSettings(isAdmin);
  const showZona = storeFlags?.deliveryEnabled !== false;

  return (
    <div>
      <div>
        <h2 className="font-display text-2xl tracking-wide uppercase">
          Pengaturan
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Atur kategori, ongkos antar, voucher, dan operasional toko di satu
          tempat.
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-6">
        <Section
          id="kategori"
          title="Kategori"
          desc="Kelompok produk di katalog. Nomor urutan kecil tampil lebih dulu."
          open={openId === "kategori"}
          onToggle={() =>
            setOpenId((current) => (current === "kategori" ? null : "kategori"))
          }
        >
          <CategorySection isAdmin={isAdmin} />
        </Section>

        {showZona && (
          <Section
            id="zona"
            title="Zona Pengiriman"
            desc="Ongkos antar per wilayah. Matikan zona yang sedang tidak dilayani."
            open={openId === "zona"}
            onToggle={() =>
              setOpenId((current) => (current === "zona" ? null : "zona"))
            }
          >
            <ZoneSection isAdmin={isAdmin} />
          </Section>
        )}

        <Section
          id="voucher"
          title="Voucher"
          desc="Kode potongan untuk pembeli. Pilih salah satu: persen atau nominal rupiah."
          open={openId === "voucher"}
          onToggle={() =>
            setOpenId((current) => (current === "voucher" ? null : "voucher"))
          }
        >
          <VoucherSection isAdmin={isAdmin} />
        </Section>

        <Section
          id="pembayaran"
          title="Cara Pembayaran"
          desc="Metode yang bisa dipilih pembeli saat checkout."
          open={openId === "pembayaran"}
          onToggle={() =>
            setOpenId((current) =>
              current === "pembayaran" ? null : "pembayaran",
            )
          }
        >
          <PaymentSection isAdmin={isAdmin} />
        </Section>

        <Section
          id="toko"
          title="Pengaturan Toko"
          desc="Batas waktu menunggu pembayaran dan masa berlaku tautan atur kata sandi."
          open={openId === "toko"}
          onToggle={() =>
            setOpenId((current) => (current === "toko" ? null : "toko"))
          }
        >
          <SettingsSection isAdmin={isAdmin} />
        </Section>
      </div>
    </div>
  );
}

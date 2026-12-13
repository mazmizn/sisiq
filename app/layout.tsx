import type { Metadata } from "next";
import "./globals.css";
import { ScalecarbProvider } from "@/components/ScalecarbProvider";

export const metadata: Metadata = {
  title: "SISIQ — Bio-Carbon Intelligence",
  description:
    "Platform riset dan optimasi proses anoda bio-karbon berbasis limbah sisik ikan dengan kecerdasan buatan, prediksi kualitas material, pemantauan batch, dan ketertelusuran digital.",
  openGraph: {
    title: "SISIQ — Bio-Carbon Intelligence",
    description:
      "Platform riset dan optimasi proses anoda bio-karbon berbasis limbah sisik ikan dengan kecerdasan buatan, prediksi kualitas material, pemantauan batch, dan ketertelusuran digital.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SISIQ — Bio-Carbon Intelligence",
    description:
      "Platform riset dan optimasi proses anoda bio-karbon berbasis limbah sisik ikan dengan kecerdasan buatan.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="bg-light-background text-light-on-background font-body antialiased">
        <ScalecarbProvider>{children}</ScalecarbProvider>
      </body>
    </html>
  );
}

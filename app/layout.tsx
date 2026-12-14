import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { ScalecarbProvider } from "@/components/ScalecarbProvider";
import { LanguageProvider } from "@/components/LanguageProvider";

export const metadata: Metadata = {
  title: "SISIQ — Advanced Materials",
  description:
    "SISIQ mengeksplorasi pengembangan material bio-karbon dengan perangkat berbantuan AI. Prediksi prototipe memerlukan validasi laboratorium.",
  openGraph: {
    title: "SISIQ — Advanced Materials",
    description:
      "Eksplorasi material bio-karbon berbantuan AI dengan validasi laboratorium sebagai bagian dari proses riset.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SISIQ — Advanced Materials",
    description: "Eksplorasi material maju berbantuan AI.",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const language = cookieStore.get("sisiq-language")?.value === "en" ? "en" : "id";

  return (
    <html lang={language}>
      <body className="bg-light-background text-light-on-background font-body antialiased">
        <LanguageProvider initialLanguage={language}>
          <ScalecarbProvider>{children}</ScalecarbProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

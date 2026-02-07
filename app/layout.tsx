import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FairCar MVP",
  description: "Comparador de coste real mensual de coches según tu uso, financiación, ayudas y reventa.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div className="container">{children}</div>
      </body>
    </html>
  );
}

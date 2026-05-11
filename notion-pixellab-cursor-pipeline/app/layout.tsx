import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Notion PixelLab Cursor Pipeline",
  description:
    "本地 MVP：Notion 规格 → PixelLab 提示词队列 → 资源校验 → Godot 路径写入 → Cursor 规则导出（参见 Notion《美术资源流程把控》）",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body
        className={`${geistSans.variable} ${geistMono.variable} bg-zinc-950 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}

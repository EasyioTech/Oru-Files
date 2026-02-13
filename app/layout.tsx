import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Oru Files - Secure File Management",
    description: "Part of the Oru ERP suite - Manage your files securely with workspace-based collaboration",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}

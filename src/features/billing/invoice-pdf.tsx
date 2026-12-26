import { Document, Page, Text, View, Image, StyleSheet, Font, renderToBuffer } from "@react-pdf/renderer";
import path from "node:path";
import { readFileSync } from "node:fs";
import type { InvoiceItem } from "./invoice-items";

Font.register({ family: "InterInvoice", fonts: [
  { src: path.join(process.cwd(), "public/fonts/inter-latin-400-normal.woff"), fontWeight: 400 },
  { src: path.join(process.cwd(), "public/fonts/inter-latin-700-normal.woff"), fontWeight: 700 },
] });
const s = StyleSheet.create({
  page: { padding: 48, fontFamily: "InterInvoice", fontSize: 10, color: "#172033", backgroundColor: "#ffffff" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingBottom: 20, borderBottomWidth: 2, borderBottomColor: "#2563eb" },
  logo: { width: 180, height: 57, objectFit: "contain" },
  title: { fontSize: 27, fontWeight: 700, color: "#172033", letterSpacing: 2 },
  muted: { color: "#64748b", fontSize: 9, marginTop: 5 },
  label: { color: "#2563eb", fontSize: 9, fontWeight: 700, marginBottom: 7, letterSpacing: 1 },
  details: { flexDirection: "row", justifyContent: "space-between", marginTop: 28, marginBottom: 38 },
  right: { textAlign: "right" },
  strong: { fontWeight: 700, fontSize: 12 },
  tableHead: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#eff6ff", padding: 12, fontWeight: 700, color: "#1d4ed8" },
  row: { flexDirection: "row", justifyContent: "space-between", padding: 12, borderBottomWidth: 1, borderBottomColor: "#e2e8f0", gap: 16 },
  desc: { flex: 1, lineHeight: 1.5 },
  totals: { marginTop: 26, marginLeft: "auto", width: 230 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", padding: 10 },
  total: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#2563eb", color: "#ffffff", padding: 12, fontWeight: 700 },
  footer: { position: "absolute", bottom: 35, left: 48, right: 48, borderTopWidth: 1, borderTopColor: "#e2e8f0", paddingTop: 10, fontSize: 8, color: "#64748b", flexDirection: "row", justifyContent: "space-between" },
});
export type InvoicePdfData = {
  number: number; projectName: string; clientName: string; clientEmail: string | null; companyName: string | null;
  description: string; currency: string; amount: string; received: string; balance: string; issued: string; due: string;
  items: InvoiceItem[];
  note?: string;
  contactPhone?: string;
  displayStatus?: string;
};
export function renderInvoicePdf(data: InvoicePdfData) {
  return renderToBuffer(<Document title={`Invoice INV-${data.number}`} author="Visionary Network">
    <Page size="A4" style={s.page}>
      <View style={s.header}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image style={s.logo} src={{ data: readFileSync(path.join(process.cwd(), "public/assets/invoice-logo.png")), format: "png" }}/>
        <View style={s.right}><Text style={s.title}>INVOICE</Text><Text style={s.muted}>INV-{String(data.number).padStart(4, "0")}</Text></View>
      </View>
      <View style={s.details}>
        <View><Text style={s.label}>BILL TO</Text><Text style={s.strong}>{data.clientName}</Text>
          {data.companyName && <Text style={s.muted}>{data.companyName}</Text>}
          {data.clientEmail && <Text style={s.muted}>{data.clientEmail}</Text>}
          {data.contactPhone && <Text style={s.muted}>{data.contactPhone}</Text>}
          <Text style={s.muted}>Project: {data.projectName}</Text></View>
        <View style={s.right}><Text style={s.label}>INVOICE DETAILS</Text><Text>Issued: {data.issued}</Text><Text style={s.muted}>Due: {data.due}</Text></View>
      </View>
      <View style={s.tableHead}><Text>DESCRIPTION</Text><Text>AMOUNT</Text></View>
      {data.items.map((item, index) => <View key={index} style={s.row} wrap={false}><Text style={s.desc}>{item.description}</Text><Text>{data.currency} {Number(item.amount).toFixed(2)}</Text></View>)}
      <View style={s.totals} wrap={false}>
        <View style={s.totalRow}><Text>Total</Text><Text>{data.currency} {data.amount}</Text></View>
        <View style={s.totalRow}><Text>Received</Text><Text>{data.currency} {data.received}</Text></View>
        <View style={s.total}><Text>Balance due</Text><Text>{data.currency} {data.balance}</Text></View>
      </View>
      {data.note && <View style={{ marginTop: 24 }}><Text style={s.label}>NOTE</Text><Text>{data.note}</Text></View>}
      <View style={s.footer} fixed><Text>Visionary Network</Text><Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}/></View>
    </Page>
  </Document>);
}

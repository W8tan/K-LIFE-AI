import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement, ReactNode } from "react";

// Примеры документов для демонстрации перевода по фото: вымышленные, с пометкой «예시 SAMPLE».
export const SAMPLE_IDS = ["rent-notice", "bank-sms", "nhis-bill"] as const;
type SampleId = (typeof SAMPLE_IDS)[number];

export const dynamic = "force-static";
export function generateStaticParams() {
  return SAMPLE_IDS.map((id) => ({ id }));
}

const FONT_DIR = path.join(process.cwd(), "node_modules", "@fontsource", "noto-sans-kr", "files");
async function fonts() {
  const load = (subset: string, weight: 400 | 700) => readFile(path.join(FONT_DIR, `noto-sans-kr-${subset}-${weight}-normal.woff`));
  const [ko4, ko7, la4, la7] = await Promise.all([load("korean", 400), load("korean", 700), load("latin", 400), load("latin", 700)]);
  return [
    { name: "Noto", data: la4, weight: 400 as const },
    { name: "Noto", data: la7, weight: 700 as const },
    { name: "Noto", data: ko4, weight: 400 as const },
    { name: "Noto", data: ko7, weight: 700 as const },
  ];
}

const Stamp = () => (
  <div style={{ position: "absolute", top: 40, right: 40, display: "flex", padding: "8px 18px", border: "4px solid #dc2626", color: "#dc2626", borderRadius: 12, fontSize: 28, fontWeight: 700, transform: "rotate(8deg)" }}>
    예시 SAMPLE
  </div>
);

const Row = ({ label, value }: { label: string; value: string }) => (
  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #e5e7eb", padding: "18px 0", fontSize: 32 }}>
    <span style={{ color: "#6b7280" }}>{label}</span>
    <span style={{ fontWeight: 700 }}>{value}</span>
  </div>
);

const Paper = ({ children }: { children: ReactNode }) => (
  <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#fbfaf7", color: "#111827", padding: "90px 70px", fontFamily: "Noto", position: "relative" }}>
    {children}
    <Stamp />
  </div>
);

const SAMPLES: Record<SampleId, () => ReactElement> = {
  "rent-notice": () => (
    <Paper>
      <div style={{ display: "flex", fontSize: 56, fontWeight: 700, justifyContent: "center", marginBottom: 50 }}>임대료 인상 안내</div>
      <div style={{ display: "flex", fontSize: 32, marginBottom: 30 }}>행복빌라 302호 임차인 귀하</div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 34, lineHeight: 1.6 }}>
        <span>그동안 계약을 성실히 지켜 주셔서 감사합니다.</span>
        <span>관리 비용 상승으로 아래와 같이 월세를 조정하고자 합니다.</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginTop: 40 }}>
        <Row label="현재 월세" value="500,000원" />
        <Row label="변경 월세" value="550,000원" />
        <Row label="적용일" value="2026년 12월 1일" />
        <Row label="회신 기한" value="2026년 11월 20일" />
      </div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 32, lineHeight: 1.6, marginTop: 40 }}>
        <span>동의하지 않으시면 회신 기한까지 연락 주시기 바랍니다.</span>
        <span>관리비는 별도입니다.</span>
      </div>
      <div style={{ display: "flex", marginTop: "auto", justifyContent: "flex-end", fontSize: 32 }}>임대인 김행복 (010-0000-0000)</div>
    </Paper>
  ),
  "bank-sms": () => (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#eef2f7", fontFamily: "Noto", padding: "70px 50px", position: "relative" }}>
      <div style={{ display: "flex", fontSize: 34, color: "#374151", marginBottom: 14, fontWeight: 700 }}>1588-0000</div>
      <div style={{ display: "flex", fontSize: 26, color: "#6b7280", marginBottom: 40 }}>문자 메시지 · 오늘 오전 9:41</div>
      <div style={{ display: "flex", flexDirection: "column", background: "white", borderRadius: 36, padding: "40px 44px", fontSize: 36, lineHeight: 1.55, color: "#111827", maxWidth: 760 }}>
        <span>[Web발신]</span>
        <span>[케이은행] 고객님의 체크카드가 해외 결제 의심 거래로 일시 정지되었습니다.</span>
        <span style={{ marginTop: 20 }}>본인 확인을 위해 아래 링크에 접속하여 계좌 비밀번호를 입력해 주세요.</span>
        <span style={{ marginTop: 20, color: "#2563eb" }}>http://k-bank-secure.example/verify</span>
        <span style={{ marginTop: 20 }}>24시간 이내 미확인 시 계좌가 해지됩니다.</span>
      </div>
      <Stamp />
    </div>
  ),
  "nhis-bill": () => (
    <Paper>
      <div style={{ display: "flex", fontSize: 30, color: "#047857", fontWeight: 700 }}>국민건강보험</div>
      <div style={{ display: "flex", fontSize: 52, fontWeight: 700, marginTop: 16, marginBottom: 40 }}>보험료 납부 안내서</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <Row label="가입자 구분" value="지역가입자 (외국인)" />
        <Row label="성명" value="KIM ALEX" />
        <Row label="고지 월" value="2026년 11월분" />
        <Row label="납부할 금액" value="152,000원" />
        <Row label="납부 기한" value="2026년 12월 10일" />
        <Row label="가상계좌" value="케이은행 000-0000-0000" />
      </div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 30, lineHeight: 1.6, marginTop: 40, color: "#374151" }}>
        <span>납부 기한이 지나면 연체금이 부과됩니다.</span>
        <span>체납 시 체류 기간 연장이 제한될 수 있습니다.</span>
        <span>자동이체를 신청하시면 편리하게 납부할 수 있습니다.</span>
      </div>
    </Paper>
  ),
};

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  // Object.hasOwn: иначе "constructor" и другие свойства Object найдутся в SAMPLES.
  const render = Object.hasOwn(SAMPLES, id) ? SAMPLES[id as SampleId] : undefined;
  if (!render) return new Response("Not found", { status: 404 });
  return new ImageResponse(render(), { width: 900, height: 1200, fonts: await fonts() });
}

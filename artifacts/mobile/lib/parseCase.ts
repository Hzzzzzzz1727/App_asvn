export type ParsedCase = {
  ticketId?: string;
  name?: string;
  phone?: string;
  serial?: string;
  model?: string;
  branch?: string;
  address?: string;
  issue?: string;
};

function clean(s: string): string {
  return s.trim().replace(/^["'\u201c\u201d\u2018\u2019]+|["'\u201c\u201d\u2018\u2019]+$/g, "").trim();
}

function findByPatterns(text: string, patterns: RegExp[]): string | undefined {
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return clean(m[1] ?? m[0]);
  }
  return undefined;
}

export function parseCase(raw: string): ParsedCase {
  const t = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  const result: ParsedCase = {};

  // Ticket ID: BH-xxx, CA-xxx, #xxx, mã ca, ticket
  result.ticketId = findByPatterns(t, [
    /(?:mã\s*ca|ticket\s*id?|ca\s*số|số\s*ca|id)[:\s#]+([A-Z0-9\-]+)/i,
    /\b(BH[-\s]?\d{3,})\b/i,
    /\b(CA[-\s]?\d{3,})\b/i,
    /\b([A-Z]{2,4}[-]\d{3,})\b/,
    /^#([A-Z0-9\-]+)/im,
  ]);

  // Name: Họ tên, khách hàng, tên kh
  result.name = findByPatterns(t, [
    /(?:họ(?:\s*và)?\s*tên|tên\s*(?:khách\s*hàng|kh?)|khách\s*hàng|customer|name)[:\s]+([^\n,;|]+)/i,
    /(?:^|\n)tên[:\s]+([^\n,;|]+)/im,
  ]);

  // Phone: SĐT, điện thoại, phone, DT
  result.phone = findByPatterns(t, [
    /(?:s(?:ố\s*)?(?:đ(?:iện\s*thoại)?|dt)|phone|tel|liên\s*hệ|lh)[:\s]+([0-9\s\+\-\.]{9,15})/i,
    /(?:^|\n|\s)((?:0|\+84)[0-9]{8,10})(?:\s|$|,|;)/m,
    /\b(0[3-9][0-9]{8})\b/,
  ]);
  if (result.phone) result.phone = result.phone.replace(/[\s\-\.]/g, "");

  // Serial: S/N, serial, seri
  result.serial = findByPatterns(t, [
    /(?:serial|s\/n|seri(?:al)?|số\s*serial|mã\s*serial)[:\s]+([A-Z0-9\-\/]+)/i,
    /\bS\/N[:\s]+([A-Z0-9\-\/]+)/i,
  ]);

  // Model: model, máy, dòng máy, TV
  result.model = findByPatterns(t, [
    /(?:model|dòng\s*máy|loại\s*(?:tv|máy)|sản\s*phẩm|product)[:\s]+([^\n,;|]+)/i,
    /(?:xiaomi|mi|redmi|tcl|samsung|lg|sony|sharp)[^\n,;|]{2,40}(?=\s|$)/i,
  ]);

  // Branch: chi nhánh, CN, branch, cửa hàng
  result.branch = findByPatterns(t, [
    /(?:chi\s*nhánh|cn|branch|cửa\s*hàng|ch|kho)[:\s]+([^\n,;|]+)/i,
  ]);

  // Address: địa chỉ, đc, địa điểm
  result.address = findByPatterns(t, [
    /(?:địa\s*chỉ|đ\/c|đc|address|địa\s*điểm)[:\s]+([^\n;|]+)/i,
  ]);

  // Issue: lỗi, tình trạng, mô tả, vấn đề, hư hỏng
  result.issue = findByPatterns(t, [
    /(?:lỗi|tình\s*trạng|mô\s*tả|vấn\s*đề|hư\s*hỏng|triệu\s*chứng|issue|problem|ghi\s*chú|gc|nội\s*dung)[:\s]+([^\n|]+(?:\n(?![A-ZÀ-Ỹa-zà-ỹ\s]+:)[^\n|]+)*)/i,
  ]);
  if (result.issue) result.issue = result.issue.trim();

  // Clean all fields
  for (const k of Object.keys(result) as (keyof ParsedCase)[]) {
    if (result[k]) result[k] = clean(result[k]!);
    if (!result[k]) delete result[k];
  }

  return result;
}

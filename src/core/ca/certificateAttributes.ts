import { ASN1HEX, X509 } from "jsrsasign";

// Fabric CA embeds registered attributes (see attributeBuilder.ts) in the issued
// certificate as a custom X.509v3 extension under this fixed OID. The extension's
// extnValue OCTET STRING content is plain UTF-8 JSON of the form
// {"attrs": {"<name>": "<value>", ...}} — verified against real enrolled certs
// in this service's own wallet (EC/P-256 keys, which node-forge cannot parse at
// all — jsrsasign handles them fine).
const FABRIC_ATTRS_OID = "1.2.3.4.5.6.7.8.1";

export function getFabricCertificateAttributes(
  pem: string
): Record<string, string> {
  const cert = new X509();
  cert.readCertPEM(pem);

  const tbsIdx = ASN1HEX.getChildIdx(cert.hex, 0)[0];
  const tbsFields = ASN1HEX.getChildIdx(cert.hex, tbsIdx);

  const extTagIdx = tbsFields.find(
    (idx) => cert.hex.substring(idx, idx + 2) === "a3" // [3] EXPLICIT extensions field
  );
  if (extTagIdx === undefined) return {};

  const extSeqIdx = ASN1HEX.getChildIdx(cert.hex, extTagIdx)[0];
  const extEntries = ASN1HEX.getChildIdx(cert.hex, extSeqIdx);

  for (const entryIdx of extEntries) {
    const fields = ASN1HEX.getChildIdx(cert.hex, entryIdx);
    const oid = ASN1HEX.hextooidstr(ASN1HEX.getV(cert.hex, fields[0]));
    if (oid !== FABRIC_ATTRS_OID) continue;

    // Last field is the extnValue OCTET STRING (the optional `critical` BOOLEAN,
    // if present, sits between the OID and it).
    const extnValueIdx = fields[fields.length - 1];
    const content = ASN1HEX.getV(cert.hex, extnValueIdx);
    const json = Buffer.from(content, "hex").toString("utf8");
    const parsed = JSON.parse(json) as { attrs?: Record<string, string> };
    return parsed.attrs ?? {};
  }

  return {};
}

export function extractRoleAndPermissions(
  attrs: Record<string, string>,
  prefix: string
): {
  userId: string | undefined;
  userName: string | undefined;
  role: string | undefined;
  permissions: string[];
} {
  const userId = attrs[`${prefix}.userId`];
  const userName = attrs[`${prefix}.userName`];
  const role = attrs[`${prefix}.role`];
  const permissionsRaw = attrs[`${prefix}.permissions`];
  const permissions =
    permissionsRaw && permissionsRaw !== "none" ? permissionsRaw.split(",") : [];
  return { userId, userName, role, permissions };
}

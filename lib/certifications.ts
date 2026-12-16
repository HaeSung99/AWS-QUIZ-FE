export const TARGET_CERT_NONE = "";

export const AWS_CERTIFICATION_OPTIONS = [
  "SAA-C03",
  "CLF-C02",
  "DVA-C02",
  "SOA-C02",
  "SAP-C02",
  "DOP-C02",
  "SCS-C02",
  "ANS-C01",
  "MLS-C01",
  "DEA-C01",
  "AIF-C01",
] as const;

export const AWS_CERTIFICATION_LABELS: Record<string, string> = {
  "": "정하지 않음",
  "SAA-C03": "SAA-C03 - Solutions Architect Associate",
  "CLF-C02": "CLF-C02 - Cloud Practitioner",
  "DVA-C02": "DVA-C02 - Developer Associate",
  "SOA-C02": "SOA-C02 - SysOps Administrator Associate",
  "SAP-C02": "SAP-C02 - Solutions Architect Professional",
  "DOP-C02": "DOP-C02 - DevOps Engineer Professional",
  "SCS-C02": "SCS-C02 - Security Specialty",
  "ANS-C01": "ANS-C01 - Advanced Networking Specialty",
  "MLS-C01": "MLS-C01 - Machine Learning Specialty",
  "DEA-C01": "DEA-C01 - Data Engineer Associate",
  "AIF-C01": "AIF-C01 - AI Practitioner",
};

const OPTION_SET = new Set<string>(AWS_CERTIFICATION_OPTIONS);

/** `AWS SAA-C03` 같은 예전 값을 `SAA-C03`으로 맞춥니다. */
export function normalizeCertificationCode(
  value: string | null | undefined,
): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const stripped = trimmed.replace(/^AWS\s+/i, "");
  const match = AWS_CERTIFICATION_OPTIONS.find(
    (code) => code.toLowerCase() === stripped.toLowerCase(),
  );
  if (match) return match;
  return OPTION_SET.has(stripped) ? stripped : stripped;
}

export function certificationSelectValue(
  value: string | null | undefined,
): string {
  return normalizeCertificationCode(value) ?? TARGET_CERT_NONE;
}

export type TitleWageStat = {
  title: string;
  count: number;
  medianWage: number | null;
};

export type VisaFiscalYearStats = {
  fiscalYear: string;
  h1bCertified: number;
  topTitles: TitleWageStat[];
  wageMedian: number | null;
  wageMin: number | null;
  wageMax: number | null;
  topCities: Array<{ city: string; state: string; count: number }>;
  permFilings: number;
};

export type CompanySponsorshipPostSignal = {
  postsYes: number;
  postsNo: number;
};

export type VisaCompanyRecord = {
  companySlug: string;
  companyName: string;
  dolMatched: boolean;
  matchedEmployerNames: string[];
  fiscalYears: VisaFiscalYearStats[];
  latestFy: VisaFiscalYearStats | null;
  priorFy: VisaFiscalYearStats | null;
};

export type VisaFuzzyReviewCandidate = {
  companySlug: string;
  companyName: string;
  dolEmployerName: string;
  score: number;
  dolH1bCount: number;
};

export type VisaSponsorsBundle = {
  schemaVersion: 2;
  generatedAt: string;
  sourceUrls: string[];
  latestFiscalYear: string;
  priorFiscalYear: string;
  ingestLog: {
    lcaSourceFile: string | null;
    lcaCsvRows: number;
    certifiedH1bRows: number;
    permCsvRows: number;
  };
  companies: VisaCompanyRecord[];
};

export const VISA_MIN_MATCHED_COMPANIES = 10;
// File formats under public/data/evals. All costs are illustrative USD.
export interface InvoiceLine {
  line: number;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface Invoice {
  invoiceNumber: string;
  vendorId: string;
  issueDate: string;
  currency: string;
  lines: InvoiceLine[];
  total: number;
}

export interface EvalCase {
  caseId: string;
  input: { ledgerInvoice: Invoice; supplierInvoice: Invoice };
  expected: { needsReview: boolean };
}

interface DatasetReference {
  datasetId: string;
  datasetVersion: string;
  workflow: string;
}

export interface EvalDataset extends DatasetReference {
  cases: EvalCase[];
}

export interface CaseResult {
  caseId: string;
  actual: { extractedInvoice: Invoice; needsReview: boolean };
  checks: {
    invoiceExtraction: { fieldsCorrect: number; fieldsTotal: number; passed: boolean };
    discrepancyDetection: { expectedFlag: boolean; actualFlag: boolean; passed: boolean };
  };
  costUsd: number;
}

export interface EvalExperiment extends DatasetReference {
  experimentId: string;
  workflowVersion: string;
  status: "completed";
  passed: boolean;
  metrics: { name: string; value: number; threshold: number; passed: boolean }[];
  results: CaseResult[];
  totalCostUsd: number;
}

export interface EvalExperimentsFile {
  experiments: EvalExperiment[];
}

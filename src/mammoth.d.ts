declare module "mammoth" {
  export interface ExtractRawTextResult {
    value: string;
    messages: any[];
  }
  export function extractRawText(options: { arrayBuffer: ArrayBuffer }): Promise<ExtractRawTextResult>;
  export function convertToHtml(options: { arrayBuffer: ArrayBuffer }): Promise<ExtractRawTextResult>;
}

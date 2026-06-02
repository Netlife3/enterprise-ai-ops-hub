export {
  chatCompletion,
  chatCompletionStream,
  createEmbedding,
  createEmbeddings,
  DeepSeekError,
} from "./deepseek";

export {
  parseStreamChunk,
  extractToken,
  isStreamDone,
  streamToSSE,
  streamToString,
  createSSEResponse,
  createSSEError,
} from "./stream";

export {
  parseDocument,
  chunkDocument,
  embedAndStore,
  vectorSearch,
  ragGenerate,
  processDocument,
} from "./rag";

export type {
  ParsedDocument,
  TextChunk,
  SearchResult,
} from "./rag";

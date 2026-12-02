export type PublishStatus = 'idle' | 'running' | 'succeeded' | 'failed' | 'not_configured';

export interface PublishState {
  status: PublishStatus;
  message: string;
  requestedAt: string | null;
  detail: {
    build_id?: string;
    publish_state?: string | null;
    deployment_url?: string | null;
    file_count?: number | null;
    completed_at?: string | null;
    counts?: { posts: number; pages: number; categories: number; tags: number } | null;
    error?: { message?: string } | null;
  } | null;
}

export interface GitPullRequest {
  number: number;
  url: string;
}
export interface GitRepositoryPort {
  branchExists(branchName: string): Promise<boolean>;
  findOpenPullRequest(head: string, base: string): Promise<GitPullRequest | null>;
  createBranch(branchName: string, baseBranch: string): Promise<void>;
  commitFiles(input: {
    branchName: string;
    message: string;
    files: Array<{ path: string; content: string }>;
  }): Promise<void>;
  createPullRequest(input: {
    title: string;
    body: string;
    head: string;
    base: string;
    reviewers?: string[];
  }): Promise<GitPullRequest>;
}
export const GIT_REPOSITORY_PORT = Symbol('GIT_REPOSITORY_PORT');

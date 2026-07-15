import { JiraStory } from '../../domain/jira-story/jira-story';
export interface JiraTransition {
  id: string;
  targetStatusName: string;
}
export interface JiraComment {
  body: string;
}
export interface JiraPort {
  getIssue(issueKey: string): Promise<JiraStory>;
  getIssueTransitions(issueKey: string): Promise<JiraTransition[]>;
  transitionIssue(issueKey: string, targetStatusName: string): Promise<void>;
  addComment(issueKey: string, comment: JiraComment): Promise<void>;
}
export const JIRA_PORT = Symbol('JIRA_PORT');

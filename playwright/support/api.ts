import type { APIRequestContext, Page, Response } from "@playwright/test";
import { expect } from "@playwright/test";

export const API_URL = "http://localhost:3001";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
type Query = Record<string, string | number | boolean | undefined>;

/**
 * Waits for the next API response for this method and path. Start it before the action that
 * sends the request, and await it after: Playwright only sees responses that arrive after the
 * wait starts. This replaces `cy.intercept(...).as(alias)` and `cy.wait("@alias")`.
 *
 * `path` is the exact pathname ("/transactions/public"), or a RegExp for paths with ids.
 * `matches` narrows further, for example on query parameters.
 */
export function waitForApi(
  page: Page,
  method: Method,
  path: string | RegExp,
  matches: (url: URL, response: Response) => boolean = () => true
): Promise<Response> {
  return page.waitForResponse((response) => {
    const url = new URL(response.url());
    if (url.origin !== API_URL || response.request().method() !== method) return false;
    const pathMatches = typeof path === "string" ? url.pathname === path : path.test(url.pathname);
    return pathMatches && matches(url, response);
  });
}

/** Waits for the next GraphQL response for this operation name (`req.alias` by operationName). */
export function waitForGraphQL(page: Page, operationName: string): Promise<Response> {
  return page.waitForResponse((response) => {
    if (response.url() !== `${API_URL}/graphql`) return false;
    const body: unknown = response.request().postDataJSON();
    return isOperation(body, operationName);
  });
}

export function isOperation(body: unknown, operationName: string): boolean {
  return (
    typeof body === "object" &&
    body !== null &&
    "operationName" in body &&
    body.operationName === operationName
  );
}

/** Reads a JSON response body as `{ results }`, the shape of this app's list endpoints. */
export async function resultsOf<T>(response: Response | Promise<Response>): Promise<T[]> {
  const body: unknown = await (await response).json();
  if (
    typeof body !== "object" ||
    body === null ||
    !("results" in body) ||
    !Array.isArray(body.results)
  ) {
    throw new Error(`expected a { results: [...] } body from ${(await response).url()}`);
  }
  return body.results as T[];
}

/** Resets the whole database to data/database-seed.json, as `cy.task("db:seed")` does. */
export async function seedDatabase(request: APIRequestContext): Promise<void> {
  const response = await request.post(`${API_URL}/testData/seed`);
  expect(response.status(), "POST /testData/seed").toBe(200);
}

/**
 * Reads seeded data through the app's test-data route, as `cy.database("find" | "filter", ...)`
 * does through `cy.task`. Matching is lodash's `_.find`/`_.filter` with an object: every key in
 * `query` must equal the record's value.
 */
export class TestData {
  constructor(private readonly request: APIRequestContext) {}

  async filter<T extends object>(entity: string, query: Query = {}): Promise<T[]> {
    const response = await this.request.get(`${API_URL}/testData/${entity}`);
    expect(response.ok(), `GET /testData/${entity}`).toBe(true);
    const { results } = (await response.json()) as { results: T[] };
    return results.filter((record) =>
      Object.entries(query).every(
        ([key, value]) => (record as Record<string, unknown>)[key] === value
      )
    );
  }

  async find<T extends object>(entity: string, query: Query = {}): Promise<T> {
    const [first] = await this.filter<T>(entity, query);
    if (!first) throw new Error(`no ${entity} matches ${JSON.stringify(query)}`);
    return first;
  }
}

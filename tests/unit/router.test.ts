import { describe, expect, it } from 'vitest';
import { buildSearchForRoute, parseRouteFromSearch } from '../../src/app/router';

describe('router query parsing', () => {
  it('parses valid flows and positive integer comparison_request_id', () => {
    expect(parseRouteFromSearch('')).toEqual({ flow: 'home', comparisonRequestId: null });
    expect(parseRouteFromSearch('?flow=quiz')).toEqual({ flow: 'quiz', comparisonRequestId: null });
    expect(parseRouteFromSearch('?flow=result')).toEqual({ flow: 'result', comparisonRequestId: null });
    expect(parseRouteFromSearch('?flow=inner_world')).toEqual({
      flow: 'inner_world',
      comparisonRequestId: null,
    });
    expect(parseRouteFromSearch('?flow=comparison&comparison_request_id=42')).toEqual({
      flow: 'comparison',
      comparisonRequestId: 42,
    });
  });

  it('safely handles unknown flows and invalid comparison IDs', () => {
    expect(parseRouteFromSearch('?flow=unknown_page')).toEqual({
      flow: 'home',
      comparisonRequestId: null,
    });
    expect(parseRouteFromSearch('?flow=comparison&comparison_request_id=abc')).toEqual({
      flow: 'comparison',
      comparisonRequestId: null,
    });
    expect(buildSearchForRoute({ flow: 'comparison', comparisonRequestId: 77 })).toBe(
      '?flow=comparison&comparison_request_id=77',
    );
  });
});

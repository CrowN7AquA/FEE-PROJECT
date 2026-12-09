import React from 'react';
import { afterEach, describe, it, expect } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ArticleGrid, FeedStatus, money } from '../src/components';
afterEach(cleanup);
describe('Reader interface', () => {
    it('does not present cached content as current', () => {
        render(<FeedStatus data={{ origin: 'cache', delayed: true }}/>);
        expect(screen.getByText(/Cached articles/)).toBeTruthy();
        expect(screen.getByText(/Publication may be delayed/)).toBeTruthy();
    });
    it('shows an honest empty news state', () => {
        render(<ArticleGrid articles={[]}/>);
        expect(screen.getByText(/No articles available yet/)).toBeTruthy();
    });
    it('formats rupee amounts from integer paise', () => {
        expect(money(50000)).toContain('500');
    });
});

import { ReactNode, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { BeerEntity } from 'types';
import { BeerItem } from './BeerItem';

/** The label grid with its empty and out-of-range states. */
export function BeerResults({
	page,
	pageCount,
	results,
	empty,
	isLoading,
	onFirstPage,
	onDeleted,
}: {
	page: number;
	pageCount: number;
	results: BeerEntity[];
	empty: ReactNode;
	isLoading: boolean;
	onFirstPage: () => void;
	onDeleted: () => void;
}) {
	const { t } = useTranslation();

	// The labels print in once: only the first batch this view receives
	const firstBatch = useRef<BeerEntity[] | null>(null);
	const settled = useRef(false);
	if (results.length > 0) {
		firstBatch.current ??= results;
		settled.current ||= firstBatch.current !== results;
	}

	const shownPage = useRef(page);
	useEffect(() => {
		if (shownPage.current !== page) {
			shownPage.current = page;
			window.scrollTo(0, 0);
		}
	}, [page]);

	if (page > pageCount && pageCount > 0) {
		return (
			<section className="state state--center">
				<h2>{t('list.outOfRangeTitle')}</h2>
				<p>{t('list.outOfRange', { count: pageCount })}</p>
				<button type="button" className="btn" onClick={onFirstPage}>
					{t('list.firstPage')}
				</button>
			</section>
		);
	}

	if (!results || results.length === 0) {
		return <section className="state state--center">{empty}</section>;
	}

	return (
		<>
			<p className="visually-hidden" role="status">
				{isLoading ? t('common.loading') : ''}
			</p>
			<div className={`beers${settled.current ? ' beers--settled' : ''}`} aria-busy={isLoading}>
				{results.map((beer, index) => (
					<BeerItem key={String(beer._id)} {...beer} index={index} onDeleted={onDeleted} />
				))}
			</div>
		</>
	);
}

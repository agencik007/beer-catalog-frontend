import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { beerService } from './beerService';
import { BeerEntity, RatingSummary } from 'types';

type SelectedBeerStatus = 'idle' | 'loading' | 'ready' | 'notFound' | 'error';

interface BeersStateInterface {
	currentPage: number;
	itemCount: number;
	pageCount: number;
	limitPerPage: number;
	results: BeerEntity[];
	selectedBeer: BeerEntity | null;
	selectedBeerId: string | null;
	selectedBeerStatus: SelectedBeerStatus;
	isError: boolean;
	isSuccess: boolean;
	isLoading: boolean;
	message: string | unknown;
	/** Latest list request; answers to older ones are ignored */
	listRequestId: string | null;
}

const initialState: BeersStateInterface = {
	currentPage: 1,
	itemCount: 0,
	pageCount: 0,
	limitPerPage: 0,
	results: [],
	selectedBeer: null,
	selectedBeerId: null,
	selectedBeerStatus: 'idle',
	isError: false,
	isSuccess: false,
	isLoading: false,
	message: '',
	listRequestId: null,
};

// Create new beer
export const createBeer = createAsyncThunk(
	'beers/create',
	async (beer: BeerEntity, thunkAPI: any) => {
		try {
			const token = thunkAPI.getState().auth.user.token;
			return await beerService.createBeer(beer, token);
		} catch (error: any) {
			const message =
				(error.response &&
					error.response.data &&
					error.response.data.message) ||
				error.message ||
				error.toString();
			return thunkAPI.rejectWithValue(message);
		}
	}
);

// Get one beer
export const getBeer = createAsyncThunk(
	'beers/getOne',
	async (id: string, thunkAPI) => {
		try {
			return await beerService.getBeer(id);
		} catch (error: any) {
			const status = error?.response?.status ?? 0;
			return thunkAPI.rejectWithValue({ status });
		}
	}
);

// Get all beers
export const getBeers = createAsyncThunk(
	'beers/getAll',
	async (params: { page: number; limit: number }, thunkAPI: any) => {
		try {
			return await beerService.getBeers(params.page, params.limit);
		} catch (error: any) {
			const message =
				(error.response &&
					error.response.data &&
					error.response.data.message) ||
				error.message ||
				error.toString();
			return thunkAPI.rejectWithValue(message);
		}
	}
);

// Get user beers
export const userBeers = createAsyncThunk(
	'beers/userBeers',
	async (params: { page: number; limit: number }, thunkAPI: any) => {
		try {
			const token = thunkAPI.getState().auth.user.token;
			return await beerService.userBeers(
				params.page,
				params.limit,
				token
			);
		} catch (error: any) {
			const message =
				(error.response &&
					error.response.data &&
					error.response.data.message) ||
				error.message ||
				error.toString();
			return thunkAPI.rejectWithValue(message);
		}
	}
);

// Delete user beer
export const deleteBeer = createAsyncThunk(
	'beers/delete',
	async (id: string, thunkAPI: any) => {
		try {
			const token = thunkAPI.getState().auth.user.token;
			return await beerService.deleteBeer(id, token);
		} catch (error: any) {
			const message =
				(error.response &&
					error.response.data &&
					error.response.data.message) ||
				error.message ||
				error.toString();
			return thunkAPI.rejectWithValue(message);
		}
	}
);

export const beerSlice = createSlice({
	name: 'beer',
	initialState,
	reducers: {
		reset: (state) => initialState,
		// Keeps the cached community rating in sync after a review changes
		ratingUpdated: (
			state,
			{ payload }: PayloadAction<{ beerId: string } & RatingSummary>
		) => {
			const { beerId, ratingAvg, ratingCount } = payload;
			if (state.selectedBeer && String(state.selectedBeer._id) === beerId) {
				state.selectedBeer.ratingAvg = ratingAvg;
				state.selectedBeer.ratingCount = ratingCount;
			}
			const listed = state.results.find((beer) => String(beer._id) === beerId);
			if (listed) {
				listed.ratingAvg = ratingAvg;
				listed.ratingCount = ratingCount;
			}
		},
	},
	extraReducers: (builder) => {
		builder
			.addCase(createBeer.pending, (state: BeersStateInterface) => {
				state.isLoading = true;
			})
			.addCase(
				createBeer.fulfilled,
				(state: BeersStateInterface, action) => {
					state.isLoading = false;
					state.isSuccess = true;
					// state.results.push(action.payload)
				}
			)
			.addCase(
				createBeer.rejected,
				(state: BeersStateInterface, action) => {
					state.isLoading = false;
					state.isError = true;
					state.message = action.payload;
				}
			)
			.addCase(getBeers.pending, (state: BeersStateInterface, action) => {
				state.isLoading = true;
				state.isError = false;
				state.listRequestId = action.meta.requestId;
			})
			.addCase(
				getBeers.fulfilled,
				(state: BeersStateInterface, action) => {
					if (state.listRequestId !== action.meta.requestId) {
						return;
					}
					state.isLoading = false;
					state.isSuccess = true;
					state.currentPage = action.payload.currentPage;
					state.itemCount = action.payload.itemCount;
					state.pageCount = action.payload.pageCount;
					state.limitPerPage = action.payload.limitPerPage;
					state.results = action.payload.results;
				}
			)
			.addCase(
				getBeers.rejected,
				(state: BeersStateInterface, action) => {
					if (state.listRequestId !== action.meta.requestId) {
						return;
					}
					state.isLoading = false;
					state.isError = true;
					state.results = [];
					state.message = action.error.message;
				}
			)
			.addCase(userBeers.pending, (state: BeersStateInterface, action) => {
				state.isLoading = true;
				state.isError = false;
				state.listRequestId = action.meta.requestId;
			})
			.addCase(
				userBeers.fulfilled,
				(state: BeersStateInterface, action) => {
					if (state.listRequestId !== action.meta.requestId) {
						return;
					}
					state.isLoading = false;
					state.isSuccess = true;
					state.currentPage = action.payload.currentPage;
					state.itemCount = action.payload.itemCount;
					state.pageCount = action.payload.pageCount;
					state.limitPerPage = action.payload.limitPerPage;
					state.results = action.payload.results;
				}
			)
			.addCase(
				userBeers.rejected,
				(state: BeersStateInterface, action) => {
					if (state.listRequestId !== action.meta.requestId) {
						return;
					}
					state.isLoading = false;
					state.isError = true;
					state.results = [];
					state.message = action.error.message;
				}
			)
			.addCase(getBeer.pending, (state: BeersStateInterface, action) => {
				state.selectedBeerStatus = 'loading';
				state.selectedBeerId = action.meta.arg;
				state.selectedBeer = null;
			})
			.addCase(getBeer.fulfilled, (state: BeersStateInterface, action) => {
				if (state.selectedBeerId !== action.meta.arg) {
					return;
				}

				const payload = action.payload;
				if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
					state.selectedBeer = null;
					state.selectedBeerStatus = 'error';
					return;
				}

				state.selectedBeer = payload;
				state.selectedBeerStatus = 'ready';
			})
			.addCase(getBeer.rejected, (state: BeersStateInterface, action) => {
				if (state.selectedBeerId !== action.meta.arg) {
					return;
				}

				state.selectedBeer = null;
				const status =
					(action.payload as { status?: number } | undefined)?.status ?? 0;
				state.selectedBeerStatus =
					status === 404 || status === 400 ? 'notFound' : 'error';
			});
	},
});

export const { reset, ratingUpdated } = beerSlice.actions;
export default beerSlice.reducer;

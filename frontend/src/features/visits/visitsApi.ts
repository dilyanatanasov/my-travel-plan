import { apiSlice } from '../../store/api/apiSlice';
import { hasLaterVisitWrites } from './visitWriteQueue';
import type { Country, Visit, CreateVisitDto, UpdateVisitDto } from '../../types';

/** Re-read the list after the last of a run of edits, not after each. */
const visitTagsWhenSettled = () =>
  hasLaterVisitWrites() ? [] : (['Visit'] as const);

export const visitsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCountries: builder.query<Country[], void>({
      query: () => '/countries',
      providesTags: ['Country'],
    }),

    getVisits: builder.query<Visit[], void>({
      query: () => '/visits',
      providesTags: ['Visit'],
    }),

    getHomeCountry: builder.query<Visit | null, void>({
      query: () => '/visits/home',
      providesTags: ['Visit'],
    }),

    addVisit: builder.mutation<Visit, CreateVisitDto>({
      query: (body) => ({
        url: '/visits',
        method: 'POST',
        body,
      }),
      invalidatesTags: visitTagsWhenSettled,
    }),

    updateVisit: builder.mutation<Visit, { id: number; data: UpdateVisitDto }>({
      query: ({ id, data }) => ({
        url: `/visits/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: visitTagsWhenSettled,
    }),

    setHomeCountry: builder.mutation<Visit, number>({
      query: (countryId) => ({
        url: `/visits/home/${countryId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Visit'],
      async onQueryStarted(countryId, { dispatch, queryFulfilled, getState }) {
        // Get countries for creating placeholder visit
        const state = getState() as { api: { queries: Record<string, { data?: Country[] }> } };
        const countriesQuery = Object.entries(state.api.queries).find(
          ([key]) => key.startsWith('getCountries')
        );
        const countries = countriesQuery?.[1]?.data || [];
        const country = countries.find((c) => c.id === countryId);

        // Optimistically update the visits cache
        const patchResult = dispatch(
          visitsApi.util.updateQueryData('getVisits', undefined, (draft) => {
            // Remove 'home' from any existing home country
            const existingHome = draft.find((v) => v.visitType === 'home');
            if (existingHome) {
              existingHome.visitType = 'trip';
            }
            // Set new home country or create placeholder
            const targetVisit = draft.find((v) => v.countryId === countryId);
            if (targetVisit) {
              targetVisit.visitType = 'home';
            } else if (country) {
              // Create placeholder visit (will be replaced by server response)
              draft.push({
                id: -Date.now(), // Temporary negative ID
                countryId,
                country,
                visitedAt: null,
                notes: null,
                visitType: 'home',
                source: 'manual',
                flightJourneyId: null,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              });
            }
          })
        );
        try {
          await queryFulfilled;
        } catch {
          // Revert on error
          patchResult.undo();
        }
      },
    }),

    removeVisit: builder.mutation<void, number>({
      query: (id) => ({
        url: `/visits/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: visitTagsWhenSettled,
    }),
  }),
});

export const {
  useGetCountriesQuery,
  useGetVisitsQuery,
  useLazyGetVisitsQuery,
  useGetHomeCountryQuery,
  useAddVisitMutation,
  useUpdateVisitMutation,
  useSetHomeCountryMutation,
  useRemoveVisitMutation,
} = visitsApi;

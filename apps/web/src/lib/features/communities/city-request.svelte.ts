/** The dialog to ask for a city. `AskForCity` links call `start`; `CityRequest`, in the root layout, sets it. */
export const cityRequest = $state({ open: false, start: async () => {} });

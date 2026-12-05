import { createContext, useContext } from 'react';

// Lets Account → "Change server" send the app back to the first-launch screen.
export const ServerContext = createContext({ canChange: false, changeServer: () => {} });
export const useServer = () => useContext(ServerContext);

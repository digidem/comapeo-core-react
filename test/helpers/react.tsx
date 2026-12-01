import type { ComapeoCoreClientApi } from '@comapeo/ipc'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type PropsWithChildren } from 'react'
import { ErrorBoundary } from 'react-error-boundary'

import { ComapeoCoreProvider } from '../../src/index.js'
import { createMockClientApi } from './client-api-mock.js'

export function createWrapper({
	clientApi = createMockClientApi() as unknown as ComapeoCoreClientApi,
	queryClient = new QueryClient(),
	getMapServerBaseUrl = async () => new URL('http://localhost:3000'),
	enableErrorBoundary,
}: {
	clientApi?: ComapeoCoreClientApi
	queryClient?: QueryClient
	getMapServerBaseUrl?: () => Promise<URL | string>
	enableErrorBoundary?: boolean
} = {}) {
	return ({ children }: PropsWithChildren<unknown>) => {
		return (
			<QueryClientProvider client={queryClient}>
				<ComapeoCoreProvider
					queryClient={queryClient}
					clientApi={clientApi}
					getMapServerBaseUrl={getMapServerBaseUrl}
				>
					{enableErrorBoundary ? (
						<ErrorBoundary fallback={null}>{children}</ErrorBoundary>
					) : (
						children
					)}
				</ComapeoCoreProvider>
			</QueryClientProvider>
		)
	}
}

import net from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import type { TestContext } from 'vitest'

/**
 * TCP proxy to a local port that rate-limits data coming back from it. Works for
 * secret-stream connections because peers are verified by key, not address.
 */
export async function startThrottledProxy(
	t: TestContext,
	{
		targetPort,
		bytesPerSecond,
	}: { targetPort: number; bytesPerSecond: number },
) {
	const chunkSize = 1024
	const chunkDelayMs = (chunkSize / bytesPerSecond) * 1000
	const sockets = new Set<net.Socket>()

	const server = net.createServer((client) => {
		const target = net.connect(targetPort, '127.0.0.1')
		sockets.add(client).add(target)
		const destroy = () => {
			client.destroy()
			target.destroy()
		}
		client.on('error', destroy).on('close', destroy)
		target.on('error', destroy).on('close', destroy)
		client.pipe(target)
		;(async () => {
			for await (const data of target as AsyncIterable<Buffer>) {
				for (let i = 0; i < data.length; i += chunkSize) {
					if (client.destroyed) return
					client.write(data.subarray(i, i + chunkSize))
					await delay(chunkDelayMs)
				}
			}
			client.end()
		})().catch(destroy)
	})

	t.onTestFinished(async () => {
		for (const socket of sockets) socket.destroy()
		await new Promise((resolve) => server.close(resolve))
	})

	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
	return { port: (server.address() as net.AddressInfo).port }
}

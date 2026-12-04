export interface LanTerminalPort {
  handles(channel: string): boolean
  invoke(channel: string, args: unknown[]): Promise<unknown>
  configure(accountId: string, activationKey: string, masterAddress?: string | null): void
  clear(): void
  findMaster(
    accountId: string,
    activationKey: string,
    knownAddress?: string | null,
    candidateAddresses?: string[]
  ): Promise<string | null>
  connectToMaster(accountId: string, activationKey: string, masterAddress?: string): Promise<string>
}

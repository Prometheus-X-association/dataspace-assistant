export interface MongoConfig {
    uri: string;
    dbName: string;
}

export class MongoConnections {
    private connections: Record<string, MongoConfig> = {};

    addConnection(name: string, config: MongoConfig): void {
        this.connections[name] = config;
    }

    getConnection(name: string): MongoConfig {
        const config = this.connections[name];
        if (!config) throw new Error(`Connection "${name}" not found.`);
        return config;
    }
}

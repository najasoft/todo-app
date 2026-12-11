const waitPort = require('wait-port');
const fs = require('fs');
const { MongoClient } = require('mongodb');

const {
    MONGO_HOST: HOST,
    MONGO_HOST_FILE: HOST_FILE,
    MONGO_USER: USER,
    MONGO_USER_FILE: USER_FILE,
    MONGO_PASSWORD: PASSWORD,
    MONGO_PASSWORD_FILE: PASSWORD_FILE,
    MONGO_DB: DB,
    MONGO_DB_FILE: DB_FILE,
} = process.env;

let client;
let items;

const read = file => fs.readFileSync(file, 'utf8').trim();

async function init() {
    const host = HOST_FILE ? read(HOST_FILE) : HOST;
    const user = USER_FILE ? read(USER_FILE) : USER;
    const password = PASSWORD_FILE ? read(PASSWORD_FILE) : PASSWORD;
    const database = (DB_FILE ? read(DB_FILE) : DB) || 'todos';

    await waitPort({ host, port: 27017 });

    const auth = user
        ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}@`
        : '';
    client = new MongoClient(`mongodb://${auth}${host}:27017`);
    await client.connect();

    items = client.db(database).collection('todo_items');
    await items.createIndex({ id: 1 }, { unique: true });

    console.log(`Connected to mongo db at host ${host}`);
}

async function teardown() {
    if (client) await client.close();
}

async function getItems() {
    return items.find({}, { projection: { _id: 0 } }).toArray();
}

async function getItem(id) {
    return items.findOne({ id }, { projection: { _id: 0 } });
}

async function storeItem(item) {
    await items.insertOne({
        id: item.id,
        name: item.name,
        completed: !!item.completed,
    });
}

async function updateItem(id, item) {
    await items.updateOne(
        { id },
        { $set: { name: item.name, completed: !!item.completed } },
    );
}

async function removeItem(id) {
    await items.deleteOne({ id });
}

module.exports = {
    init,
    teardown,
    getItems,
    getItem,
    storeItem,
    updateItem,
    removeItem,
};

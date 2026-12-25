export default class RemoteTaskQueue {

    constructor() {
        this.tasks = [];
        this.timeStamp = 0;
    }
    static getInstance() {
        if (!RemoteTaskQueue.instance) {
            RemoteTaskQueue.instance = new RemoteTaskQueue();
        }
        return RemoteTaskQueue.instance;
    }

    addTask(taskFunc) {
        const task = function () {
            return taskFunc.apply(this);
        }.bind(this);
        this.tasks.push(task);
        this.run();
    }

    async run() {
        if (this.tasks.length <= 0) return;
        if (this.timeStamp === 0 || Date.now() - this.timeStamp > 15000) {
            this.timeStamp = Date.now();
            const task = this.tasks.shift();
            await task();
            this.timeStamp = 0;
            this.run();
        }
    }

}

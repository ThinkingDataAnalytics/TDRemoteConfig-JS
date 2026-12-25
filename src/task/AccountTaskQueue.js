import AnalyticUtil from './AnalyticUtil';

export default class AccountTaskQueue {

    constructor() {
        this.tasks = [];
        this.timeStamp = 0;
    }

    static getInstance() {
        if (!AccountTaskQueue.instance) {
            AccountTaskQueue.instance = new AccountTaskQueue();
        }
        return AccountTaskQueue.instance;
    }

    addTask(taskFunc, args) {
        const task = function () {
            return taskFunc.apply(this, args);
        }.bind(this);
        this.tasks.push(task);
        this.run();
    }

    async run() {
        if (this.tasks.length <= 0) return;
        if (this.timeStamp === 0 || AnalyticUtil.getCurrentTimeStamp() - this.timeStamp > 3000) {
            this.timeStamp = AnalyticUtil.getCurrentTimeStamp();
            const task = this.tasks.shift();
            await task();
            this.timeStamp = 0;
            this.run();
        }
    }

}

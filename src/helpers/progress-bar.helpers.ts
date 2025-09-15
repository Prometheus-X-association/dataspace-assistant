import cliProgress from "cli-progress";

/**
 * ProgressBarHelpers
 * @description This class is used to create a progress bar
 */ 
export class ProgressBarHelpers {
    public progressBar: cliProgress.SingleBar;
    public total: number = 0;
    public current: number = 0;

    /**
     * Constructor
     * @param name
     * @param total
     */
    constructor(name: string, total: number){
        this.progressBar = new cliProgress.SingleBar({
            format: `${name} |{bar}| {percentage}% || {value}/{total} batch\n`,
            barCompleteChar: '\u2588',
            barIncompleteChar: '\u2591',
            hideCursor: true
        });

        this.progressBar.start(total, 0);
    }

    /**
     * Update the progress bar
     * @param total
     * @description This method is used to update the progress bar
     */
    public update(total?: number){
        this.current += total ?? 1;
        this.progressBar.update(this.current);
    }

    /**
     * Stop the progress bar
     * @description This method is used to stop the progress bar
     */
    public stop(){
        this.progressBar.stop();
    }
}

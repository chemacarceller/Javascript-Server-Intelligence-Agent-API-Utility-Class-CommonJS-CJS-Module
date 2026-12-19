const HOST_IAGENT = process.env.HOST_IAGENT || '127.0.0.1';
const PORT_IAGENT = process.env.PORT_IAGENT || '4500';
const PRIVATE_AGENT_URL = `http://${HOST_IAGENT}:${PORT_IAGENT}/api`; 

// In-memory map to store active timers by sessionId
const pendingClosures = new Map();

// Wait time before permanent deletion (e.g., 10 seconds)
const GRACE_PERIOD_MS = 10000;

// Controller class that handles all AJAX requests
class ApiIAgentController {

    constructor() {
    }

    async initAgent(req, res) {
    
        try {

            const { mode, appName } = req.body;

            // We make the request to the intelligence agent service
            const response = await fetch(`${PRIVATE_AGENT_URL}/init-agent`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mode: mode || 'NormalDB',
                    appName: appName || 'NotDefinedApp'
                })
            });

            const data = await response.json();

            // If an error has occurred in the Intelligence Agent module, we forward it to the catch block
            if (!response.ok) throw new Error(JSON.stringify(data));
    
            // Respond to the HTTP client to close the request
            return res.status(200).json({ 
                success: true, 
                message: 'Intelligence Agent sucessfully initialized',
                sessionId: data.sessionId,
                status: response.status 
            });            

        } catch (error) {


            const realDetail = error.cause ? error.cause.message : error.message;

            let errorTarget = 'Error in the Agent API Controller Module Failed to intialize the agent';
            let detailsTarget = realDetail;

            if (this.#isJsonValid(realDetail)) {
                const parsedJson = JSON.parse(realDetail);
                errorTarget = parsedJson.error || errorTarget;
                detailsTarget = parsedJson.details || parsedJson;
            }

            return res.status(500).json({
                success: false,
                error: errorTarget,
                details: detailsTarget
            });        
        }
    }


    async createCustomModel(req, res) {
        
        try {

            const { sessionId, modelName, from, system, parameters } = req.body;

            // We make the request to the intelligence agent service
            const response = await fetch(`${PRIVATE_AGENT_URL}/create-custom-model`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId, modelName, from, system, parameters })
            });

            const data = await response.json();

            // If an error has occurred in the Intelligence Agent module, we forward it to the catch block
            if (!response.ok) throw new Error(JSON.stringify(data));

            // Respond to the HTTP client to close the request
            return res.status(200).json({ 
                success: true, 
                message: 'Model created successfully',
                status: response.status 
            });

        } catch (error) {


            const realDetail = error.cause ? error.cause.message : error.message;

            let errorTarget = 'Error in the Agent API Controller Module Failed to create custom model';
            let detailsTarget = realDetail;

            if (this.#isJsonValid(realDetail)) {
                const parsedJson = JSON.parse(realDetail);
                errorTarget = parsedJson.error || errorTarget;
                detailsTarget = parsedJson.details || parsedJson;
            }

            return res.status(500).json({
                success: false,
                error: errorTarget,
                details: detailsTarget
            });        
        }
    }


    async fixModelSystem(req, res) {

        try {

            const { sessionId, system, parameters } = req.body;

            // We make the request to the intelligence agent service
            const response = await fetch(`${PRIVATE_AGENT_URL}/fix-model-system`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId, system, parameters })
            });

            const data = await response.json();

            // If an error has occurred in the Intelligence Agent module, we forward it to the catch block
            if (!response.ok) throw new Error(JSON.stringify(data));

            // Respond to the HTTP client to close the request
            return res.status(200).json({ 
                success: true, 
                message: 'Model fixed successfully',
                status: response.status 
            });

        } catch (error) {


            const realDetail = error.cause ? error.cause.message : error.message;

            let errorTarget = 'Error in the Agent API Controller Module Failed to fix the model';
            let detailsTarget = realDetail;

            if (this.#isJsonValid(realDetail)) {
                const parsedJson = JSON.parse(realDetail);
                errorTarget = parsedJson.error || errorTarget;
                detailsTarget = parsedJson.details || parsedJson;
            }

            return res.status(500).json({
                success: false,
                error: errorTarget,
                details: detailsTarget
            });        
        }
    }


    async sendMessage(req, res) {

        try {

            const { sessionId, message, type, promptWrapper, model } = req.body;

            // We make the request to the intelligence agent service
            const response = await fetch(`${PRIVATE_AGENT_URL}/send-message`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId, message, type, promptWrapper, model })
            });

            const data = await response.json();

            // If an error has occurred in the Intelligence Agent module, we forward it to the catch block
            if (!response.ok) throw new Error(JSON.stringify(data));

            // Respond to the HTTP client to close the request
            return res.status(200).json({ 
                success: true, 
                message: 'Message sent successfully',
                answer: data.answer,
                status: response.status 
            });            

        } catch (error) {

            const realDetail = error.cause ? error.cause.message : error.message;

            let errorTarget = 'Error in the Agent API Controller Module Failed to send the message';
            let detailsTarget = realDetail;

            if (this.#isJsonValid(realDetail)) {
                const parsedJson = JSON.parse(realDetail);
                errorTarget = parsedJson.error || errorTarget;
                detailsTarget = parsedJson.details || parsedJson;
            }

            return res.status(500).json({
                success: false,
                error: errorTarget,
                details: detailsTarget
            });        
        }
    }

    async expiredSessionConsult(req, res) {

        try {

            const { sessionId } = req.body;

            // We make the request to the intelligence agent service
            const response = await fetch(`${PRIVATE_AGENT_URL}/expired-session-consult`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId })
            });

            const data = await response.json();

            // If an error has occurred in the Intelligence Agent module, we forward it to the catch block
            if (!response.ok) throw new Error(JSON.stringify(data));

            // Respond to the HTTP client to close the request
            return res.status(200).json({ 
                success: true, 
                msg: data.msg,
                status: data.status 
            });

        } catch (error) {


            const realDetail = error.cause ? error.cause.message : error.message;

            let errorTarget = 'Error in the Agent API Controller Module Failed to consult the expired session';
            let detailsTarget = realDetail;

            if (this.#isJsonValid(realDetail)) {
                const parsedJson = JSON.parse(realDetail);
                errorTarget = parsedJson.error || errorTarget;
                detailsTarget = parsedJson.details || parsedJson;
            }

            return res.status(500).json({
                success: false,
                error: errorTarget,
                details: detailsTarget
            });        
        }
    }

    async closureNotify(req, res) {

        try {

            const { activeSessionIds } = req.body;

            console.log("Requesting the Intelligence Agent to close these sessions fom the app server : " + activeSessionIds);

            if (Array.isArray(activeSessionIds)) {

                activeSessionIds.forEach((sessionId) => {

                    // If a timer already existed for this ID, we reset it
                    if (pendingClosures.has(sessionId)) clearTimeout(pendingClosures.get(sessionId));

                        // We schedule the deletion for 10 seconds from now
                        const timeoutId = setTimeout(async () => {

                            try {

                                const response = await fetch(`${PRIVATE_AGENT_URL}/closure-notify`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ activeSessionIds: [sessionId] })
                                });

                                // Avoid an error if PRIVATE_AGENT_URL returns 204 with no JSON body
                                const data = response.status !== 204 ? await response.json().catch(() => ({})) : {};

                                if (!response.ok) throw new Error(JSON.stringify(data));

                                console.log(`Session permanently closed after grace period notified to the app server : ${sessionId}`);

                        } catch (err) {
                            console.error(`Error closing session notified to the app server ${sessionId}:`, err);
                        } finally {
                            pendingClosures.delete(sessionId);
                        }
                    }, GRACE_PERIOD_MS);

                    pendingClosures.set(sessionId, timeoutId);
                });
            }

            // We respond IMMEDIATELY to the browser (outside the setTimeout and the loop)
            return res.sendStatus(204);

        } catch (error) {

            const realDetail = error.cause ? error.cause.message : error.message;

            let errorTarget = 'Error in the Agent API Controller Module Failed to notify the closure';
            let detailsTarget = realDetail;

            if (this.#isJsonValid(realDetail)) {
                const parsedJson = JSON.parse(realDetail);
                errorTarget = parsedJson.error || errorTarget;
                detailsTarget = parsedJson.details || parsedJson;
            }

            return res.status(500).json({
                success: false,
                error: errorTarget,
                details: detailsTarget
            });
        }
    }

    async closureCancel(req, res) {

        try {

            const { activeSessionIds } = req.body;
            const cancelledIds = [];

            console.log("Requesting the Intelligence Agent to CANCEL the closure these sessions from the app server : " + activeSessionIds);

            if (Array.isArray(activeSessionIds)) {

                activeSessionIds.forEach((sessionId) => {

                    if (pendingClosures.has(sessionId)) {
                        clearTimeout(pendingClosures.get(sessionId));
                        pendingClosures.delete(sessionId);
                        console.log(`Closure cancelled for session  notified to the app server : ${sessionId}`);
                        cancelledIds.push(sessionId);
                    }
                });
            }

            // We return which IDs were actually saved
            return res.status(200).json({ cancelledIds });

        } catch (error) {

            return res.status(500).json({
                success: false,
                error: 'Failed to cancel session closure',
                details: error.message
            });
        }
    }
    
    #isJsonValid(str) {
        if (typeof str !== 'string') return false;
        try {
            const result = JSON.parse(str);
            return (typeof result === 'object' && result !== null);
        } catch (e) {
            return false;
        }
    }
}

module.exports = ApiIAgentController;
const axios = require('axios');
const { parseXML, extractJobsFromXML } = require('../utils/xmlParser');
const jobQueue = require('../config/queue');

const JOB_APIS = [
  { url: 'https://jobicy.com/?feed=job_feed', type: 'jp1' },
  { url: 'https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time', type: 'jp2' },
  { url: 'https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france', type: 'jp3' },
  { url: 'https://jobicy.com/?feed=job_feed&job_categories=design-multi-media', type: 'jp4' },
  { url: 'https://jobicy.com/?feed=job_feed&job_categories=data-science', type: 'jp5' },
  { url: 'https://jobicy.com/?feed=job_feed&job_categories=copywriting', type: 'jp6' },
  { url: 'https://jobicy.com/?feed=job_feed&job_categories=business', type: 'jp7' },
  { url: 'https://jobicy.com/?feed=job_feed&job_categories=management', type: 'jp8' },
  { url: 'https://www.higheredjobs.com/rss/articleFeed.cfm', type: 'jp9' },
];

const fetchJobsFromAPI = async (apiConfig) => {
  try {
    console.log(`Fetching jobs from: ${apiConfig.url}`);
    
    const response = await axios.get(apiConfig.url, {
      timeout: 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; JobImporter/1.0)',
      },
    });

    const parsedXML = await parseXML(response.data);
    let jobs = extractJobsFromXML(parsedXML);
    
    jobs = jobs.map(job => ({
      ...job,
      sourceUrl: apiConfig.url,
      inputType: apiConfig.type,
      sourceId: job.sourceId || `${apiConfig.type}-${Date.now()}-${Math.random()}`,
    }));

    console.log(`Fetched ${jobs.length} jobs from ${apiConfig.type}`);
    return jobs;
  } catch (error) {
    console.error(`Error fetching from ${apiConfig.url}:`, error.message);
    throw error;
  }
};

const startJobFetcher = async () => {
  console.log('Starting job fetch process...');
  let totalJobsFetched = 0;
  let totalJobsQueued = 0;
  
  for (const apiConfig of JOB_APIS) {
    try {
      console.log(`Processing API: ${apiConfig.type} (${apiConfig.url})`);
      
      const jobs = await fetchJobsFromAPI(apiConfig);
      
      if (!jobs || jobs.length === 0) {
        console.log(`No jobs found for ${apiConfig.type}, skipping...`);
        continue;
      }
      
      totalJobsFetched += jobs.length;
      console.log(`Fetched ${jobs.length} jobs from ${apiConfig.type}`);
      
      const ImportLog = require('../models/ImportLog');
      const importLog = new ImportLog({
        fileName: apiConfig.url,
        importDateTime: new Date(),
        inputType: apiConfig.type,
        importId: `1.${Date.now()}.${Math.floor(Math.random() * 1000)}`,
        total: jobs.length,
        new: 0,
        updated: 0,
        failed: 0,
        status: 'processing',
      });
      await importLog.save();
      console.log(`Created import log: ${importLog._id}`);
      
      const jobPromises = jobs.map((job, index) => {
        return jobQueue.add('process-job', {
          job,
          importLogId: importLog._id.toString(),
          importLog: importLog.toObject(),
        }, {
          jobId: `${importLog._id}-${index}`,
        });
      });
      
      await Promise.all(jobPromises);
      totalJobsQueued += jobs.length;
      console.log(`Added ${jobs.length} jobs to queue for ${apiConfig.type}`);
      
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`Failed to process API ${apiConfig.type}:`, error.message);
      console.error('Error details:', error);
      
      try {
        const ImportLog = require('../models/ImportLog');
        const importLog = new ImportLog({
          fileName: apiConfig.url,
          importDateTime: new Date(),
          inputType: apiConfig.type,
          total: 0,
          new: 0,
          updated: 0,
          failed: 0,
          status: 'failed',
          failedJobs: [{
            reason: 'API fetch failed',
            error: error.message,
          }],
        });
        await importLog.save();
      } catch (logError) {
        console.error('Failed to create import log:', logError);
      }
    }
  }
  
  console.log('\nImport Summary:');
  console.log(`Total jobs fetched: ${totalJobsFetched}`);
  console.log(`Total jobs queued: ${totalJobsQueued}`);
  console.log('Job fetch process completed');
};

module.exports = {
  startJobFetcher,
  fetchJobsFromAPI,
};


const mongoose = require('mongoose');
const dotenv   = require('dotenv');
dotenv.config();

const { User, Student, Company, JobFairEvent, JobPosting, Application, Review, Interview } = require('../models');

const DEPARTMENTS = ['Software Engineering', 'Computer Science', 'Data Science', 'Cyber Security', 'AI & ML'];

const STUDENT_NAMES = [
  'Amna Malik','Aymen Akhtar','Sara Ahmed','Ali Raza','Fatima Noor',
  'Bilal Khan','Zara Hussain','Omar Sheikh','Hina Baig','Usman Ali',
  'Sana Mirza','Hassan Nawaz','Maryam Qureshi','Faisal Iqbal','Nida Rehman',
  'Talha Mehmood','Aisha Tariq','Kamran Javed','Rabia Siddiqui','Saad Farooq',
  'Mehwish Zahid','Arslan Butt','Iqra Azam','Hamza Rana','Maira Chaudhry',
  'Zain Ul Abideen','Layla Hashmi','Ahsan Raza','Noman Ashraf','Bushra Malik',
  'Adnan Yousaf','Sadia Perveen','Fahad Saleem','Kiran Nasir','Waqar Ahmad',
  'Sumbul Riaz','Tariq Mahmood','Rukhsana Bibi','Imran Sohail','Naila Aslam',
  'Shahzad Hussain','Amreen Fatima','Junaid Waheed','Ghazala Sattar','Aamir Shafiq',
  'Sidra Munir','Fawad Anwar','Huma Batool','Raza Haider','Saima Rafiq',
  'Muneeb Asghar','Tooba Khalid','Asad Mehmood','Neha Siddique','Kashif Latif',
  'Uzma Nawaz','Zohaib Raza','Maria Nisar','Osama Tariq','Farah Rehman',
  'Waheed Ullah','Sundas Pervaiz','Haider Ali','Rimsha Baig','Mudassir Khan',
  'Anam Sheikh','Shoaib Akhtar','Noor Fatima','Jahanzaib Awan','Asma Qasim',
  'Khurram Shahzad','Iram Shabbir','Daniyal Aziz','Hifza Hussain','Saqib Manzoor',
  'Tehreem Arif','Zubair Ahmad','Rida Tahir','Naeem Ullah','Kanwal Zafar',
  'Farheen Malik','Tauseef Akhtar','Mahnoor Sarwar','Jawad Iqbal','Sehrish Naz',
  'Waqas Akram','Anum Shafiq','Arif Hussain','Sawera Baig','Ehsan Elahi',
  'Nabeela Rashid','Salman Akhtar','Dur-e-Shahwar','Mujtaba Raza','Sahrish Nadeem',
];

const COMPANY_DATA = [
  { name:'Arbisoft',            industry:'Software Development', size:'500-1000', founded:'2011', website:'arbisoft.com',       location:'Lahore',    about:'Premier software company building edtech and SaaS products globally.' },
  { name:'Systems Limited',     industry:'IT Services',          size:'1000+',    founded:'1977', website:'systemsltd.com',     location:'Lahore',    about:'Leading IT company delivering digital transformation solutions.' },
  { name:'NetSol Technologies', industry:'ERP / Fintech',        size:'1000+',    founded:'1990', website:'netsol.com',         location:'Lahore',    about:'Global provider of IT services and enterprise software.' },
  { name:'TechCorp Pakistan',   industry:'Software Development', size:'200-500',  founded:'2015', website:'techcorp.pk',        location:'Islamabad', about:'Building next-generation software solutions for enterprises.' },
  { name:'10Pearls',           industry:'Software Development', size:'500-1000', founded:'2004', website:'10pearls.com',       location:'Islamabad', about:'Digital innovation company focused on mobile and web development.' },
  { name:'Teradata Pakistan',   industry:'Data Analytics',       size:'200-500',  founded:'2010', website:'teradata.com',       location:'Karachi',   about:'Enterprise analytics and data warehousing solutions provider.' },
  { name:'Contour Software',    industry:'Software Development', size:'500-1000', founded:'2006', website:'contour.com',        location:'Karachi',   about:'Software development center for North American clients.' },
  { name:'Tkxel',               industry:'Software Development', size:'200-500',  founded:'2010', website:'tkxel.com',          location:'Lahore',    about:'Full-stack development company specializing in cloud solutions.' },
  { name:'Folio3 Software',     industry:'AI / Software',        size:'200-500',  founded:'2005', website:'folio3.com',         location:'Karachi',   about:'AI-first software development company with global reach.' },
  { name:'Confiz',              industry:'Software Development', size:'200-500',  founded:'2018', website:'confiz.com',         location:'Lahore',    about:'Technology partner delivering digital products and services.' },
  { name:'i2c Inc',             industry:'Fintech',              size:'500-1000', founded:'2001', website:'i2cinc.com',         location:'Lahore',    about:'Global fintech platform powering digital payments.' },
  { name:'Inbox Business Tech', industry:'Telecom / IT',         size:'200-500',  founded:'2000', website:'inboxbiz.com',       location:'Islamabad', about:'ICT solutions for telecom and enterprise sectors.' },
  { name:'PureLogics',          industry:'Software Development', size:'50-200',   founded:'2006', website:'purelogics.net',     location:'Lahore',    about:'Custom software development and digital marketing agency.' },
  { name:'Xavor Corporation',   industry:'Software Development', size:'50-200',   founded:'2003', website:'xavor.com',          location:'Lahore',    about:'Engineering and software services company.' },
  { name:'Sapience Systems',    industry:'AI / Data Science',    size:'50-200',   founded:'2016', website:'sapiencesystems.com',location:'Islamabad', about:'AI and data science company building intelligent solutions.' },
];

const JOB_TITLES = [
  { title:'Backend Developer',        type:'Full-time',  salMin:80,  salMax:120, tags:['Node.js','MongoDB','REST API','Express.js'] },
  { title:'Frontend Developer',       type:'Full-time',  salMin:70,  salMax:110, tags:['React.js','TypeScript','Redux','CSS'] },
  { title:'Full Stack Developer',     type:'Full-time',  salMin:90,  salMax:140, tags:['MERN Stack','Node.js','React','MongoDB'] },
  { title:'Software Engineer Intern', type:'Internship', salMin:25,  salMax:45,  tags:['JavaScript','Python','Git','Agile'] },
  { title:'Data Analyst',             type:'Full-time',  salMin:70,  salMax:100, tags:['Python','SQL','Tableau','Excel'] },
  { title:'Data Scientist',           type:'Full-time',  salMin:100, salMax:150, tags:['Python','ML','TensorFlow','Pandas'] },
  { title:'DevOps Engineer',          type:'Full-time',  salMin:90,  salMax:130, tags:['Docker','Kubernetes','AWS','CI/CD'] },
  { title:'QA Engineer',              type:'Full-time',  salMin:60,  salMax:90,  tags:['Selenium','JIRA','Agile','Test Cases'] },
  { title:'QA Intern',                type:'Internship', salMin:20,  salMax:35,  tags:['Manual Testing','JIRA','Bug Reporting'] },
  { title:'UI/UX Designer',           type:'Full-time',  salMin:65,  salMax:95,  tags:['Figma','Adobe XD','Prototyping','User Research'] },
  { title:'Mobile App Developer',     type:'Full-time',  salMin:80,  salMax:120, tags:['React Native','Flutter','iOS','Android'] },
  { title:'React Frontend Intern',    type:'Internship', salMin:25,  salMax:40,  tags:['React.js','JavaScript','HTML/CSS','Git'] },
  { title:'ML Engineer',              type:'Full-time',  salMin:110, salMax:160, tags:['Python','PyTorch','NLP','Computer Vision'] },
  { title:'Cloud Engineer',           type:'Full-time',  salMin:100, salMax:145, tags:['AWS','Azure','Terraform','Linux'] },
  { title:'Cybersecurity Analyst',    type:'Full-time',  salMin:85,  salMax:125, tags:['Network Security','Penetration Testing','SIEM'] },
  { title:'Business Analyst',         type:'Full-time',  salMin:60,  salMax:90,  tags:['Requirements Gathering','SQL','Agile','Excel'] },
  { title:'Product Manager Intern',   type:'Internship', salMin:30,  salMax:50,  tags:['Product Thinking','Jira','User Stories'] },
  { title:'Database Administrator',   type:'Full-time',  salMin:75,  salMax:110, tags:['MongoDB','PostgreSQL','MySQL','Performance Tuning'] },
];

const REVIEW_TEXTS = [
  'Excellent interview process. Panel was professional and technically sound. Received offer within 48 hours.',
  'Great experience overall. Technical questions were relevant and interviewers were helpful.',
  'Very organized process with clear communication at every stage. Highly recommend applying here.',
  'Good company culture. The technical round was challenging but fair. HR was responsive.',
  'Smooth interview experience. Got timely feedback and the team was welcoming.',
  'Interview was well-structured with both technical and behavioral rounds. Good work environment.',
  'Professional team and clear job expectations. The onboarding process was also well planned.',
  'Positive experience overall. Minor delay in feedback but process was transparent.',
  'Interview was fair but HR communication could be improved. Technical round was solid.',
  'Average experience. Questions were standard but process took longer than expected.',
  'Good opportunity. Interview was challenging which shows they value quality candidates.',
  'Highly professional environment. Got to meet the team which gave insight into company culture.',
  'Impressed by the structured interview format. Felt respected throughout the process.',
  'Great learning experience even just from the interview. Interviewers shared useful insights.',
  'The technical panel was knowledgeable. Would have liked faster response time from HR.',
];

const SKILLS_BY_DEPT = {
  'Software Engineering': ['React.js','Node.js','MongoDB','Express.js','Git','JavaScript','TypeScript','Redux'],
  'Computer Science':     ['Python','Java','C++','Data Structures','Algorithms','SQL','OOP'],
  'Data Science':         ['Python','Pandas','NumPy','Tableau','SQL','Machine Learning','Matplotlib'],
  'Cyber Security':       ['Network Security','Penetration Testing','Linux','Wireshark','SIEM','Cryptography'],
  'AI & ML':              ['Python','TensorFlow','PyTorch','NLP','Computer Vision','Scikit-learn','Deep Learning'],
};

const CITIES = ['Islamabad','Lahore','Rawalpindi','Karachi','Peshawar'];
const IV_TIMES = ['9:00 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','2:00 PM','2:30 PM','3:00 PM','3:30 PM'];
const STATUSES = ['pending','shortlisted','hired','rejected'];
const IV_STATUSES = ['pending','confirmed','completed'];

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected. Clearing existing data...');

  await Promise.all([
    User.deleteMany(), Student.deleteMany(), Company.deleteMany(),
    JobFairEvent.deleteMany(), JobPosting.deleteMany(),
    Application.deleteMany(), Review.deleteMany(), Interview.deleteMany(),
  ]);

  // ADMIN
  const admin = await User.create({ name:'Admin TPO', email:'admin@fast.edu.pk', password:'admin123', role:'admin', isApproved:true });

  // COMPANIES
  console.log('Creating companies...');
  const companyUsers = [];
  for (const co of COMPANY_DATA) {
    const user = await User.create({ name:co.name, email:`hr@${co.website}`, password:'company123', role:'company', isApproved:true });
    await Company.create({ userId:user._id, industry:co.industry, size:co.size, founded:co.founded, website:co.website, location:co.location, about:co.about });
    companyUsers.push(user);
  }
  // 2 pending
  await User.create({ name:'TechVentures Pvt Ltd', email:'hr@techventures.pk', password:'company123', role:'company', isApproved:false });
  await User.create({ name:'NextGen Robotics',     email:'hr@nextgenrobotics.pk', password:'company123', role:'company', isApproved:false });

  // STUDENTS
  console.log('Creating students...');
  const studentUsers = [];
  for (let i = 0; i < STUDENT_NAMES.length; i++) {
    const name  = STUDENT_NAMES[i];
    const batch = i < 50 ? '22i' : '21i';
    const num   = 3100 + i;
    const dept  = DEPARTMENTS[i % DEPARTMENTS.length];
    const gpa   = parseFloat((2.5 + Math.random() * 1.5).toFixed(2));

    let email = `i${num}@nu.edu.pk`;
    if (i === 0) email = 'i222715@nu.edu.pk';
    if (i === 1) email = 'i222476@nu.edu.pk';

    const user = await User.create({ name, email, password:'student123', role:'student', isApproved:true });
    await Student.create({
      userId:         user._id,
      rollNumber:     i === 0 ? '22i-2715' : i === 1 ? '22i-2476' : `${batch}-${num}`,
      department:     dept,
      gpa:            i === 0 ? 3.62 : i === 1 ? 3.71 : gpa,
      graduationYear: batch === '22i' ? 2026 : 2025,
      phone:          `+92-3${Math.floor(10+Math.random()*89)}-${Math.floor(1000000+Math.random()*8999999)}`,
      location:       CITIES[i % 5],
      skills:         SKILLS_BY_DEPT[dept].slice(0, 4 + (i % 4)),
      bio:            `${dept} student at FAST NUCES passionate about technology and innovation.`,
    });
    studentUsers.push(user);
  }

  // JOB FAIRS
  console.log('Creating job fairs...');
  const fairs = await JobFairEvent.insertMany([
    { title:'Spring Job Fair 2026',   date:new Date('2026-05-15'), venue:'FAST Islamabad - Main Hall',       description:'Annual spring recruitment drive connecting top companies with FAST graduates.', status:'active',    createdBy:admin._id },
    { title:'Tech Expo 2026',         date:new Date('2026-06-08'), venue:'FAST Peshawar - Auditorium',       description:'Technology-focused fair featuring leading IT companies and startups.',           status:'upcoming',  createdBy:admin._id },
    { title:'Summer Internship Fair', date:new Date('2026-07-03'), venue:'FAST Lahore - Sports Complex',     description:'Dedicated internship fair for students seeking summer placements.',                status:'upcoming',  createdBy:admin._id },
    { title:'AI & Data Science Fair', date:new Date('2026-08-20'), venue:'FAST Karachi - Convention Center', description:'Specialized fair for AI, ML, and Data Science roles.',                           status:'upcoming',  createdBy:admin._id },
    { title:'Winter Fair 2025',       date:new Date('2025-12-10'), venue:'FAST Islamabad - Main Hall',       description:'Winter recruitment drive with 39 participating companies.',                      status:'completed', createdBy:admin._id },
    { title:'Fall Career Fair 2025',  date:new Date('2025-09-15'), venue:'FAST Lahore - Main Auditorium',    description:'Fall semester job fair with focus on full-time placements.',                      status:'completed', createdBy:admin._id },
  ]);

  // JOB POSTINGS
  console.log('Creating job postings...');
  const jobs = [];
  for (let ci = 0; ci < companyUsers.length; ci++) {
    const numJobs = 2 + (ci % 4);
    for (let ji = 0; ji < numJobs; ji++) {
      const jt   = JOB_TITLES[(ci * 3 + ji) % JOB_TITLES.length];
      const fair = fairs[(ci + ji) % 3];
      const job  = await JobPosting.create({
        companyId:   companyUsers[ci]._id,
        fairId:      fair._id,
        title:       jt.title,
        type:        jt.type,
        location:    COMPANY_DATA[ci].location,
        salary:      `PKR ${jt.salMin}k-${jt.salMax}k`,
        description: `We are looking for a talented ${jt.title} to join ${COMPANY_DATA[ci].name}. You will work on exciting projects in a collaborative environment.`,
        tags:        jt.tags,
        isActive:    true,
      });
      jobs.push(job);
    }
  }

  // APPLICATIONS
  console.log('Creating applications...');
  const usedPairs  = new Set();
  const appRecords = [];

  for (let si = 0; si < studentUsers.length; si++) {
    const numApps = 2 + (si % 5);
    for (let ai = 0; ai < numApps; ai++) {
      const job     = jobs[(si * 3 + ai * 7) % jobs.length];
      const pairKey = `${studentUsers[si]._id}-${job._id}`;
      if (usedPairs.has(pairKey)) continue;
      usedPairs.add(pairKey);

      const status = STATUSES[(si + ai) % STATUSES.length];
      const app    = await Application.create({
        studentId: studentUsers[si]._id,
        jobId:     job._id,
        fairId:    job.fairId,
        status,
        coverNote: `I am excited about the ${job.title} position and believe my background aligns with your requirements.`,
        appliedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      });
      appRecords.push({ app, student:studentUsers[si], job, status });
    }
  }

  // INTERVIEWS
  console.log('Creating interviews...');
  const shortlistApps = appRecords.filter(a => a.status === 'shortlisted' || a.status === 'hired');
  for (let i = 0; i < Math.min(shortlistApps.length, 80); i++) {
    const { app, job } = shortlistApps[i];
    const ivDate = new Date('2026-05-15');
    ivDate.setDate(ivDate.getDate() + (i % 5));
    await Interview.create({
      applicationId: app._id,
      studentId:     app.studentId,
      companyId:     job.companyId,
      fairId:        job.fairId,
      date:          ivDate,
      time:          IV_TIMES[i % IV_TIMES.length],
      venue:         `Booth ${10 + (i % 30)}, Hall ${['A','B','C'][i % 3]}`,
      status:        IV_STATUSES[i % IV_STATUSES.length],
    });
  }

  // REVIEWS
  console.log('Creating reviews...');
  const doneApps    = appRecords.filter(a => a.status === 'hired' || a.status === 'rejected');
  const usedReviews = new Set();
  for (let i = 0; i < Math.min(doneApps.length, 60); i++) {
    const { app, job } = doneApps[i];
    const key = `${app.studentId}-${job.companyId}`;
    if (usedReviews.has(key)) continue;
    usedReviews.add(key);
    await Review.create({
      studentId: app.studentId,
      companyId: job.companyId,
      jobId:     job._id,
      rating:    3 + (i % 3),
      text:      REVIEW_TEXTS[i % REVIEW_TEXTS.length],
      createdAt: new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000),
    });
  }

  // SUMMARY
  const counts = {
    students:     await User.countDocuments({ role:'student' }),
    companies:    await User.countDocuments({ role:'company' }),
    fairs:        await JobFairEvent.countDocuments(),
    jobs:         await JobPosting.countDocuments(),
    applications: await Application.countDocuments(),
    interviews:   await Interview.countDocuments(),
    reviews:      await Review.countDocuments(),
  };

  console.log('\n✅ Seed complete!\n');
  console.log('📊 Database Summary:');
  Object.entries(counts).forEach(([k,v]) => console.log(`   ${k}: ${v}`));
  console.log('\n🔑 Login Credentials:');
  console.log('   Admin:   admin@fast.edu.pk   / admin123');
  console.log('   Student: i222715@nu.edu.pk   / student123  (Amna Malik)');
  console.log('   Student: i222476@nu.edu.pk   / student123  (Aymen Akhtar)');
  console.log('   Company: hr@arbisoft.com     / company123  (Arbisoft)');
  process.exit(0);
};

seed().catch(err => { console.error('Seed error:', err.message); process.exit(1); });

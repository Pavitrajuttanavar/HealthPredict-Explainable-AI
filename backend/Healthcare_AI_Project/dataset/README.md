# Diabetes model dataset and scope

## Dataset used by the application

`diabetes.csv` is the Pima Indians Diabetes Database, originating from the U.S. National Institute of Diabetes and Digestive and Kidney Diseases (NIDDK). The commonly distributed cohort contains 768 records of women aged 21 years and older of Pima Indian heritage: 500 records with Outcome 0 and 268 with Outcome 1.

The source variables are:

- Pregnancies: lifetime number of pregnancies
- Glucose: plasma glucose concentration measured 2 hours after an oral glucose tolerance test (mg/dL)
- BloodPressure: diastolic blood pressure (mm Hg)
- SkinThickness: triceps skin-fold thickness (mm)
- Insulin: 2-hour serum insulin (mu U/mL)
- BMI: body mass index
- DiabetesPedigreeFunction: family-history-related score
- Age: age in years
- Outcome: 0 = tested negative; 1 = tested positive in the source cohort

## Features used by this application

The model uses Glucose, BloodPressure, SkinThickness, Insulin, BMI, DiabetesPedigreeFunction, and Age. The source's lifetime `Pregnancies` count is not used because the application asks a different question (current pregnant: Yes/No). Current pregnancy status is stored for context only and is not a model feature.

Zero values in Glucose, BloodPressure, SkinThickness, Insulin, and BMI are treated as missing source measurements and median-imputed by the training pipeline.

## Critical limitations

- The cohort contains women aged 21+ of Pima Indian heritage only. The app therefore does not produce predictions for male patients or people under 21.
- This is a small historical cohort. It is not representative of every population and is not externally validated for this application.
- The source outcome represents diabetes status in the cohort. It should not be described as a universally validated future-onset risk score.
- Low / Moderate / High are illustrative application display bands over the model probability, not clinical thresholds.
- Educational project use only. Never use the output for diagnosis, treatment, or medical decisions.

## Source and attribution

Original source: National Institute of Diabetes and Digestive and Kidney Diseases (NIDDK). The dataset is commonly distributed as the Pima Indians Diabetes Database and documented in the machine-learning literature. A dataset description lists the 768 female participants, age restriction, variables, and class counts: Smith, J.W., Everhart, J.E., Dickson, W.C., Knowler, W.C., & Johannes, R.S. (1988), “Using the ADAP learning algorithm to forecast the onset of diabetes mellitus,” Proceedings of the Symposium on Computer Applications and Medical Care, pp. 261–265.

A public dataset description is available at: https://search.r-project.org/CRAN/refmans/VIM/html/diabetes.html


import re
import math
from collections import Counter

STOP_WORDS = set("""
a an the is are was were be been being
of in on at to for from with and or but
we you your our they their it this that
as by about into have has had will can
should must required desirable apply
looking seeking candidate candidates
""".split())


def tokenize(text):
    words = re.findall(r"\b\w+\b", text.lower())

    return [
        word for word in words
        if word not in STOP_WORDS
    ]


def analyze_resume(resume, job_description):

    resume_tokens = tokenize(resume)
    job_tokens = tokenize(job_description)

    if not resume_tokens or not job_tokens:
        raise ValueError("Both inputs need meaningful text.")

    resume_counts = Counter(resume_tokens)
    job_counts = Counter(job_tokens)

    vocabulary = set(resume_tokens + job_tokens)

    def tfidf(counts):
        weights = {}

        for word in vocabulary:
            df = int(word in resume_counts)
            df += int(word in job_counts)

            idf = math.log(3 / (1 + df)) + 1

            weights[word] = counts[word] * idf

        return weights

    resume_vector = tfidf(resume_counts)
    job_vector = tfidf(job_counts)

    dot_product = sum(
        resume_vector[word] * job_vector[word]
        for word in vocabulary
    )

    resume_norm = math.sqrt(
        sum(value ** 2 for value in resume_vector.values())
    )

    job_norm = math.sqrt(
        sum(value ** 2 for value in job_vector.values())
    )

    denominator = resume_norm * job_norm

    similarity = (
        dot_product / denominator
        if denominator else 0
    )

    return {
        "similarity_score": round(similarity * 100, 2),
        "method": "TF-IDF and Cosine Similarity"
    }

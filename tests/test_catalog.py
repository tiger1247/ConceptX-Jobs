import unittest
from unittest.mock import patch
import collect

class SkillTests(unittest.TestCase):
    def test_specific_terms(self):
        self.assertEqual(collect.skill_tags('JavaScript, SQL Server, React Native, C#, .NET, PowerBI'),
                         ['JavaScript','SQL Server','React Native','C#','.NET','Power BI'])
        self.assertEqual(collect.skill_tags('NoSQL, PostgreSQL, C++ and NodeJS. NoSQL'),
                         ['NoSQL','PostgreSQL','C++','Node.js'])

    def test_public_catalogue_only_holds_terms(self):
        jobs = {'jobs':[{'title':'Software Engineer','absolute_url':'https://example.org/position',
                      'location':{'name':'Pune'},'content':'<p>3 years of experience with Java and AWS. Nonpublic test string.</p>'}]}
        with patch.object(collect,'get',return_value=jobs):
            row = collect.collect('Stripe')[2][0]
        self.assertEqual(row[4],3)
        self.assertEqual(row[7],['Java','AWS'])
        self.assertNotIn('Nonpublic',str(row))

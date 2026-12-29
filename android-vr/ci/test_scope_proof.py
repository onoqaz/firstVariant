"""Functional gates for scoped release classification; not gameplay unit tests."""
import copy
import unittest
from family_proof import projects, independent_specs
from scope_data import family_partition
from scope_proof import changes
from release_proof import canonical_hash


def snapshot():
    configured=projects()
    return {"schema":1,"common_hash":"a"*64,"project_contract_hash":canonical_hash(configured),
            "groups":{name:"b"*64 for name in configured},
            "family_keys":{name:"c"*64 for name in configured},
            "local_leaf_counts":{name:1 for name in configured}}


class ScopeGatePolicy(unittest.TestCase):
    def test_only_matching_common_and_actual_changed_group_keys(self):
        old=snapshot(); new=copy.deepcopy(old); name=next(iter(old["groups"]))
        new["groups"][name]="d"*64;new["family_keys"][name]="e"*64
        env={"semantic":"same"}
        self.assertEqual(changes(old,new,env,env),[name])
        self.assertIsNone(changes(old,new,env,{"semantic":"different"}))
        self.assertIsNone(changes(old,new|{"common_hash":"f"*64},env,env))
        self.assertIsNone(changes(old,new|{"family_keys":old["family_keys"]},env,env))
        self.assertIsNone(changes(old,old,env,env))

    def test_real_canonical_partition_is_nonempty(self):
        configured=projects()
        part=family_partition(configured,independent_specs(configured))
        self.assertEqual(set(part["groups"]),set(configured))
        self.assertTrue(all(n>=1 for n in part["local_leaf_counts"].values()))
        self.assertGreater(part["tracked_common_count"],0)

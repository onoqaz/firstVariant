#!/usr/bin/env python3
"""Conservative presentation-only partition derived from canonical order/text FKs.

Only display text leaves and a covered vehicle's color are scoped initially.
Any semantic fault, order progression, new entity, shared/common or unknown input
stays in the common hash. No hand-maintained family dependency map.
"""
import json
import hashlib
from pathlib import Path
import re

from input_proof import tracked_digest, command
from release_proof import canonical_hash

DATA = Path(__file__).resolve().parents[1] / "game/src/data"
COMMON = "__uncovered_or_common__"
LOCAL_FIELDS = {"orders": {"complaintTextUid","quoteTextUid"},
                "customers": {"nameTextUid"}, "vehicles": {"nameTextUid"}}


def read(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError("nonregular catalog input")
    return json.loads(path.read_text(encoding="utf-8"))


def leaves(value, field=""):
    if isinstance(value, dict):
        for k,v in value.items():
            yield from leaves(v,k)
    elif isinstance(value,list):
        for v in value:
            yield from leaves(v,field)
    elif isinstance(value,str):
        yield field,value


def partition(configured, omit=frozenset()):
    root = Path(command(["git","rev-parse","--show-toplevel"]))
    entities = DATA/"entities"
    order_owner = {o["uid"]:name for name,p in configured.items() for o in p["orders"]}
    orders = {p.stem:read(p) for p in (entities/"orders").glob("order.*.json")}
    if not set(order_owner).issubset(orders):
        raise ValueError("scenario UID missing from canonical orders")
    owners = {"orders":{uid:{order_owner.get(uid,COMMON)} for uid in orders},
              "customers":{}, "vehicles":{}}
    for uid, order in orders.items():
        for table, field in (("customers","customerUid"),("vehicles","vehicleUid")):
            owners[table].setdefault(order[field],set()).add(order_owner.get(uid,COMMON))

    # All other references to a presentation record make it common.
    records=[(p,read(p)) for p in sorted(entities.rglob("*.json"))]
    for p,record in records:
        for field,value in leaves(record):
            for table,prefix,fk in (("customers","customer.","customerUid"),("vehicles","vehicle.","vehicleUid")):
                if value.startswith(prefix) and not (p.parent.name=="orders" and field==fk):
                    owners[table].setdefault(value,set()).add(COMMON)
    text_owners = {}
    for p,record in records:
        table = p.parent.name
        scope = owners.get(table,{}).get(p.stem,{COMMON})
        for field, value in leaves(record):
            if value.startswith("text."):
                groups = scope if field in LOCAL_FIELDS.get(table,set()) else {COMMON}
                text_owners.setdefault(value,set()).update(groups)

    excluded_paths=set(omit)
    common_parts=[]
    local={name:{} for name in configured}
    def pathstr(p): return p.relative_to(root).as_posix()
    def local_value(groups, key, value):
        if not groups or COMMON in groups or not groups.issubset(configured):
            return False
        for name in groups:
            local[name][key]=value
        return True
    for p in sorted((DATA/"text").glob("ru.*.json")):
        values=read(p); name=pathstr(p)
        if not isinstance(values,dict) or any(not isinstance(v,str) for v in values.values()):
            raise ValueError("unexpected text dictionary shape")
        shared={}; ownership={}
        for uid,value in values.items():
            groups=text_owners.get(uid,{COMMON})
            if local_value(groups,name+":"+uid,value):
                ownership[uid]=sorted(groups)
            else:
                shared[uid]=value
        # Canonical keys/ownership and every common value retained; only display
        # values of wholly covered leaves moved to project hash.
        excluded_paths.add(name)
        common_parts.append([name,p.stat().st_mode&0o777,shared,ownership])
    for p in sorted((entities/"vehicles").glob("vehicle.*.json")):
        vehicle=read(p); groups=owners["vehicles"].get(p.stem,{COMMON})
        color=vehicle.get("color"); name=pathstr(p)
        if isinstance(color,str) and re.fullmatch(r"#[0-9a-fA-F]{6}",color) and local_value(groups,name+":color",color):
            excluded_paths.add(name)
            common_parts.append([name,p.stat().st_mode&0o777,{k:v for k,v in vehicle.items() if k!="color"},sorted(groups)])
    common, count=tracked_digest(excluded_paths)
    return {"common_hash":canonical_hash({"tracked":common,"presentation_shape":common_parts}),
            "groups":{name:canonical_hash(values) for name,values in local.items()},
            "tracked_common_count":count,"local_leaf_counts":{g:len(v) for g,v in local.items()}}

def family_partition(configured, independent):
    # One pass for all family keys: common raw/partition hash plus each project's
    # own canonical presentation leaves and actual independent spec bytes.
    part=partition(configured,set(independent.values()))
    root=Path(command(["git","rev-parse","--show-toplevel"]))
    groups=dict(part["groups"])
    for name,rel in independent.items():
        path=root/rel
        if path.is_symlink() or not path.is_file():
            raise ValueError("unclassified independent spec")
        groups[name]=canonical_hash([groups[name],rel,path.stat().st_mode&0o777,hashlib.sha256(path.read_bytes()).hexdigest()])
    part["common_hash"]=canonical_hash([part["common_hash"],independent])
    part["groups"]=groups
    return part
